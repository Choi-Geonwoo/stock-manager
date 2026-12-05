import { useEffect, useMemo, useRef, useState } from "react";
import { bankService } from "../../api/bank/bankApi";
import { itemCategoryApi } from "../../api/item-category/itemCategoryApi";
import { userInstitutionInputApi } from "../../api/user-institution-input/userInstitutionInputApi";

function getToday() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function getMonth(date) {
  return date.slice(0, 7);
}

function getSnapshotDate(month, type) {
  const [year, monthNumber] = month.split("-").map(Number);
  const day =
    type === "start"
      ? 1
      : new Date(year, monthNumber, 0).getDate();
  return `${month}-${String(day).padStart(2, "0")}`;
}

function getPreviousMonth(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  const previous = new Date(year, monthNumber - 2, 1);
  return `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, "0")}`;
}

const ROW_COUNT = 5;

function emptyRows(banks) {
  return Object.fromEntries(
    banks.map((bank) => [
      bank.bninfr_no,
      Array.from({ length: ROW_COUNT }, (_, index) => ({
        input_no: null,
        item_cat_no: "",
        category_name: "",
        input_value: "",
        display_order: index + 1,
      })),
    ]),
  );
}

function rowsForDate(banks, categories, inputs, date) {
  const rows = emptyRows(banks);
  const categoryNames = new Map(categories.map((category) => [category.itemCat_no, category.cat_nm]));

  inputs
    .filter((input) => input.base_date === date)
    .sort((left, right) => (Number(left.display_order) || 0) - (Number(right.display_order) || 0))
    .forEach((input) => {
      const bankRows = rows[input.bninfr_no];
      if (!bankRows) return;

      let rowIndex = bankRows.findIndex((row) => !row.input_no);
      if (rowIndex === -1) {
        rowIndex = bankRows.length;
        bankRows.push(null);
      }

      bankRows[rowIndex] = {
        input_no: input.input_no,
        item_cat_no: input.item_cat_no,
        category_name: input.category_name || categoryNames.get(input.item_cat_no) || "기타",
        input_value: String(input.input_value ?? ""),
        display_order: rowIndex + 1,
      };
    });

  return rows;
}

function rowsForMonth(banks, categories, inputs, month) {
  const startDate = getSnapshotDate(month, "start");
  const endDate = getSnapshotDate(month, "end");
  return {
    [startDate]: rowsForDate(banks, categories, inputs, startDate),
    [endDate]: rowsForDate(banks, categories, inputs, endDate),
  };
}

function amountOf(value) {
  const normalized = String(value ?? "").replace(/[₩,\s]/g, "");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : 0;
}

function snapshotDates(inputs) {
  return [...new Set(inputs.map((input) => input.base_date).filter(Boolean))].sort().reverse();
}

function totalsForDate(banks, inputs, date) {
  const totals = Object.fromEntries(banks.map((bank) => [bank.bninfr_no, 0]));
  inputs
    .filter((input) => input.base_date === date)
    .forEach((input) => {
      if (Object.hasOwn(totals, input.bninfr_no)) {
        totals[input.bninfr_no] += amountOf(input.input_value);
      }
    });
  return totals;
}

function totalsForYear(banks, inputs, year) {
  const totals = Object.fromEntries(banks.map((bank) => [bank.bninfr_no, 0]));
  for (let monthNumber = 1; monthNumber <= 12; monthNumber += 1) {
    const month = `${year}-${String(monthNumber).padStart(2, "0")}`;
    const monthEnd = getSnapshotDate(month, "end");
    const monthTotals = totalsForDate(banks, inputs, monthEnd);
    banks.forEach((bank) => {
      totals[bank.bninfr_no] += monthTotals[bank.bninfr_no];
    });
  }
  return totals;
}

/** 은행별 날짜 스냅샷과 자산 입력 저장 상태를 관리한다. */
export function useUserInstitutionInput() {
  const [banks, setBanks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [snapshots, setSnapshots] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(() => getMonth(getToday()));
  const [selectedYear, setSelectedYear] = useState(() => selectedMonth.slice(0, 4));
  const [selectedPeriod, setSelectedPeriod] = useState(() =>
    String(Number(selectedMonth.slice(5, 7))),
  );
  const selectedMonthRef = useRef(selectedMonth);
  const startDate = getSnapshotDate(selectedMonth, "start");
  const endDate = getSnapshotDate(selectedMonth, "end");
  const [rows, setRows] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPageData() {
      setLoading(true);
      setLoadFailed(false);
      setError("");

      try {
        const [bankResponse, categoryResponse, inputResponse] = await Promise.all([
          bankService.getBanks(),
          itemCategoryApi.getItemCategories(1, 100, { useyn: "Y" }),
          userInstitutionInputApi.getAllUserInstitutionInputs(),
        ]);
        if (
          !Array.isArray(bankResponse.data) ||
          !Array.isArray(categoryResponse.data) ||
          !Array.isArray(inputResponse.data)
        ) {
          throw new Error("자산 입력 화면의 목록 응답 형식이 올바르지 않습니다.");
        }
        if (!active) return;

        const loadedBanks = bankResponse.data;
        const loadedCategories = categoryResponse.data;
        const loadedInputs = inputResponse.data;
        const loadedRows = rowsForMonth(
          loadedBanks,
          loadedCategories,
          loadedInputs,
          selectedMonthRef.current,
        );

        setBanks(loadedBanks);
        setCategories(loadedCategories);
        setSnapshots(loadedInputs);
        setRows(loadedRows);
      } catch (loadError) {
        console.error("자산 입력 화면 데이터 조회 실패:", loadError);
        if (active) {
          setLoadFailed(true);
          setError("은행·항목 또는 자산 내역을 불러오지 못했습니다.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPageData();
    return () => {
      active = false;
    };
  }, [reloadVersion]);

  const dates = useMemo(() => snapshotDates(snapshots), [snapshots]);
  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const commonYears = Array.from(
      { length: 41 },
      (_, index) => String(currentYear - 20 + index),
    );
    return [...new Set([
      ...commonYears,
      ...dates.map((date) => date.slice(0, 4)),
      selectedYear,
    ])].sort((left, right) => right.localeCompare(left));
  }, [dates, selectedYear]);
  const annualBankTotals = useMemo(
    () => totalsForYear(banks, snapshots, selectedYear),
    [banks, snapshots, selectedYear],
  );
  const previousMonth = getPreviousMonth(selectedMonth);
  const previousDates = {
    start: getSnapshotDate(previousMonth, "start"),
    end: getSnapshotDate(previousMonth, "end"),
  };
  const hasPreviousSnapshot = {
    start: dates.includes(previousDates.start),
    end: dates.includes(previousDates.end),
  };
  const previousTotals = useMemo(
    () => ({
      [startDate]: hasPreviousSnapshot.start
        ? totalsForDate(banks, snapshots, previousDates.start)
        : {},
      [endDate]: hasPreviousSnapshot.end
        ? totalsForDate(banks, snapshots, previousDates.end)
        : {},
    }),
    [banks, snapshots, startDate, endDate, hasPreviousSnapshot.start, hasPreviousSnapshot.end, previousDates.start, previousDates.end],
  );
  const bankTotals = useMemo(
    () => ({
      [startDate]: Object.fromEntries(
        banks.map((bank) => [
          bank.bninfr_no,
          (rows[startDate]?.[bank.bninfr_no] ?? []).reduce(
            (sum, row) => sum + amountOf(row.input_value),
            0,
          ),
        ]),
      ),
      [endDate]: Object.fromEntries(
        banks.map((bank) => [
          bank.bninfr_no,
          (rows[endDate]?.[bank.bninfr_no] ?? []).reduce(
            (sum, row) => sum + amountOf(row.input_value),
            0,
          ),
        ]),
      ),
    }),
    [banks, rows, startDate, endDate],
  );

  const selectMonth = (month) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return;
    }
    setSelectedYear(month.slice(0, 4));
    setSelectedPeriod(String(Number(month.slice(5, 7))));
    if (month === selectedMonthRef.current) return;
    selectedMonthRef.current = month;
    setSelectedMonth(month);
    const nextRows = rowsForMonth(banks, categories, snapshots, month);
    setRows(nextRows);
    setError("");
    setNotice("");
  };

  const selectYear = (year) => {
    if (!/^\d{4}$/.test(year)) return;
    setSelectedYear(year);
    if (selectedPeriod !== "all") {
      selectMonth(`${year}-${String(Number(selectedPeriod)).padStart(2, "0")}`);
    }
  };

  const selectPeriod = (period) => {
    if (period === "all") {
      setSelectedPeriod("all");
      setError("");
      setNotice("");
      return;
    }
    if (!/^(?:[1-9]|1[0-2])$/.test(period)) return;
    selectMonth(`${selectedYear}-${String(Number(period)).padStart(2, "0")}`);
  };

  const updateRow = (date, bankNo, rowIndex, updates) => {
    setRows((current) => ({
      ...current,
      [date]: {
        ...current[date],
        [bankNo]: current[date][bankNo].map((row, index) =>
          index === rowIndex ? { ...row, ...updates } : row,
        ),
      },
    }));
    setNotice("");
  };

  const save = async () => {
    if (loadFailed || loading) {
      setError("기준정보와 기존 내역을 먼저 불러와야 저장할 수 있습니다.");
      return;
    }
    if (banks.length === 0 || categories.length === 0) {
      setError("날짜, 금융기관, 등록 항목을 확인하세요.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    const payload = [startDate, endDate].flatMap((date) =>
      banks.flatMap((bank) =>
        (rows[date]?.[bank.bninfr_no] ?? [])
          .filter((row) => row.item_cat_no)
          .map((row, index) => ({
            input_no: row.input_no,
            bninfr_no: bank.bninfr_no,
            item_cat_no: row.item_cat_no,
            input_value: row.input_value,
            base_date: date,
            display_order: row.display_order || index + 1,
          })),
      ),
    );

    try {
      const response = await userInstitutionInputApi.saveUserInstitutionInputs(payload);
      if (!Array.isArray(response.data)) {
        throw new Error("자산 스냅샷 저장 응답 형식이 올바르지 않습니다.");
      }
      const saved = rowsForMonth(banks, categories, [
        ...snapshots.filter((input) => input.base_date !== startDate && input.base_date !== endDate),
        ...response.data,
      ], selectedMonth);
      setSnapshots((current) => [
        ...current.filter((input) => input.base_date !== startDate && input.base_date !== endDate),
        ...response.data,
      ]);
      setRows(saved);
      setNotice("자산 스냅샷이 저장되었습니다.");
    } catch (saveError) {
      console.error("자산 스냅샷 저장 실패:", saveError);
      setError("저장에 실패했습니다. 입력 내용을 확인한 뒤 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  const retryLoad = () => setReloadVersion((version) => version + 1);

  return {
    banks,
    categories,
    snapshots,
    selectedMonth,
    selectedYear,
    selectedPeriod,
    yearOptions,
    annualBankTotals,
    startDate,
    endDate,
    setSelectedMonth: selectMonth,
    setSelectedYear: selectYear,
    setSelectedPeriod: selectPeriod,
    rows,
    hasPreviousSnapshot,
    previousTotals,
    bankTotals,
    loading,
    saving,
    loadFailed,
    error,
    notice,
    updateRow,
    save,
    retryLoad,
  };
}
