import { useEffect, useMemo, useState } from "react";
import { bankService } from "../../../api/bank/bankApi";
import { itemCategoryApi } from "../../../api/item-category/itemCategoryApi";
import { userInstitutionInputApi } from "./userInstitutionInputApi";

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
const won = new Intl.NumberFormat("ko-KR");

export function formatInputAmount(value) {
  const raw = String(value ?? "").replace(/[₩,\s]/g, "");
  return /^-?\d+$/.test(raw) && Number.isSafeInteger(Number(raw))
    ? won.format(Number(raw))
    : String(value ?? "");
}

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
        input_value: formatInputAmount(input.input_value),
        display_order: rowIndex + 1,
      };
    });

  return rows;
}

function rowsForMonth(banks, categories, inputs, month) {
  const startDate = getSnapshotDate(month, "start");
  const endDate = getSnapshotDate(month, "end");
  const hasOpening = inputs.some(input => input.base_date === startDate);
  const openingSource = hasOpening ? startDate : getSnapshotDate(getPreviousMonth(month), "end");
  const openingRows = rowsForDate(banks, categories, inputs, openingSource);
  if (!hasOpening) {
    // 새로 만든 화면 행에서만 ID를 제거해 저장 시 전월 원본을 수정하지 않는다.
    for (const bankRows of Object.values(openingRows)) {
      for (const row of bankRows) row.input_no = null;
    }
  }
  return {
    [startDate]: openingRows,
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

function monthlyBalances(banks, inputs, year, dates) {
  const balance = (month) => {
    const date = getSnapshotDate(month, "end");
    return dates.includes(date) ? totalsForDate(banks, inputs, date) : null;
  };
  const january = year + "-01";
  let previous = balance(getPreviousMonth(january));
  return Array.from({ length: 12 }, (_, index) => {
    const month = String(index + 1);
    const totals = balance(year + "-" + month.padStart(2, "0"));
    const row = { month, totals, previous };
    previous = totals;
    return row;
  });
}

/** 은행별 날짜 스냅샷과 자산 입력 저장 상태를 관리한다. */
export function useUserInstitutionInput(selectedYear, period) {
  const [banks, setBanks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [snapshots, setSnapshots] = useState([]);
  const selectedPeriod = period === "all" ? "all" : String(Number(period));
  const selectedMonth = selectedYear + "-" + (period === "all" ? "01" : period);
  const startDate = getSnapshotDate(selectedMonth, "start");
  const endDate = getSnapshotDate(selectedMonth, "end");
  const [drafts, setDrafts] = useState({});
  const rows = useMemo(() => drafts[selectedMonth] ??
    rowsForMonth(banks, categories, snapshots, selectedMonth),
    [banks, categories, snapshots, drafts, selectedMonth]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [error, setError] = useState("");
  const [lastSavedMonth, setLastSavedMonth] = useState(null);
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
        setBanks(loadedBanks);
        setCategories(loadedCategories);
        setSnapshots(loadedInputs);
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
  const monthlyRows = useMemo(
    () => period === "all" ? monthlyBalances(banks, snapshots, selectedYear, dates) : [],
    [banks, snapshots, selectedYear, dates, period],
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

  const updateRow = (date, bankNo, rowIndex, updates) => {
    setDrafts(previous => {
      const current = previous[selectedMonth] ?? rows;
      return {
        ...previous,
        [selectedMonth]: {
          ...current,
          [date]: {
            ...current[date],
            [bankNo]: current[date][bankNo].map((row, index) =>
              index === rowIndex ? { ...row, ...updates } : row),
          },
        },
      };
    });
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

    const incomplete = [startDate, endDate].some(date =>
      Object.values(rows[date] ?? {}).some(bankRows =>
        bankRows.some(row => !row.item_cat_no && String(row.input_value).trim())
      )
    );
    if (incomplete) {
      setError("금액을 입력한 행의 항목을 선택해 주세요.");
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
            input_value: row.input_value.replace(/[₩,\s]/g, ""),
            base_date: date,
            display_order: row.display_order || index + 1,
          })),
      ),
    );

    if (!payload.length) {
      setSaving(false);
      setError("저장할 항목을 선택해 주세요.");
      return;
    }
    try {
      const response = await userInstitutionInputApi.saveUserInstitutionInputs(payload);
      if (!Array.isArray(response.data)) {
        throw new Error("자산 스냅샷 저장 응답 형식이 올바르지 않습니다.");
      }
      setSnapshots((current) => [
        ...current.filter((input) => input.base_date !== startDate && input.base_date !== endDate),
        ...response.data,
      ]);
      setDrafts(previous => {
        const next = { ...previous };
        delete next[selectedMonth];
        return next;
      });
      setLastSavedMonth(selectedMonth);
      setNotice(selectedMonth + " 자산 내역이 저장되었습니다.");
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
    openingSourceDate: !dates.includes(startDate) && dates.includes(previousDates.end)
      ? previousDates.end
      : null,
    selectedMonth,
    selectedYear,
    selectedPeriod,
    monthlyRows,
    startDate,
    endDate,
    lastSavedMonth,
    hasDrafts: Object.keys(drafts).length > 0,
    dirtyMonths: Object.keys(drafts),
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
