import { createElement, useEffect, useMemo, useState, useCallback } from "react";
import { stockService } from "../../api/stock/stockApi";
import { nationService } from "../../api/nation/nationApi";

const PAGE_SIZE = 10;

const initialForm = {
  ntncd: "",
  stcktea: "",
  stcknm: "",
  alctn: "",
  useyn: "Y",
};

export function useStock() {
  const [stocks, setStocks] = useState([]);
  const [nations, setNations] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [searchNtncd, setSearchNtncd] = useState("");
  const [searchStcktea, setSearchStcktea] = useState("");
  const [searchAlctn, setSearchAlctn] = useState("");
  const [searchStcknm, setSearchStcknm] = useState("");
  const [searchUseyn, setSearchUseyn] = useState("Y");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  // ===============================
  // 국가 조회
  // ===============================
  const loadNations = useCallback(async () => {
    try {
      const res = await nationService.getNations();

      setNations(
        Array.isArray(res.data)
          ? res.data
          : []
      );

    } catch (err) {

      console.error(err);

      setNations([]);
    }
  }, []);

  // ===============================
  // 주식 조회
  // ===============================
  const loadStocks = useCallback(
    async (currentPage = 1, searchValues = null) => {

      try {
        const activeSearchValues = searchValues ?? {
          ntncd: searchNtncd,
          stcktea: searchStcktea,
          alctn: searchAlctn,
          stcknm: searchStcknm,
          useyn: searchUseyn,
        };

        const res =
          await stockService.getStocks(
            currentPage,
            PAGE_SIZE,
            activeSearchValues.ntncd,
            activeSearchValues.stcktea,
            activeSearchValues.alctn,
            activeSearchValues.stcknm,
            activeSearchValues.useyn
          );

        if (
          res.data &&
          Array.isArray(res.data.data)
        ) {

          setStocks(res.data.data);
          setTotal(res.data.total);
          setPage(currentPage);

        } else {

          setStocks([]);
          setTotal(0);

        }

      } catch (err) {

        console.error(err);

        setStocks([]);
        setTotal(0);

      }
    },
    [searchNtncd, searchStcktea, searchAlctn, searchStcknm, searchUseyn]
  );

  useEffect(() => {

    loadStocks(1);
    loadNations();

  }, [loadNations]);

  // ===============================
  // 입력값 검증
  // ===============================
  const validateForm = () => {

    if (!form.ntncd) {
      alert("국가를 선택하세요.");
      return false;
    }

    if (!form.stcktea.trim()) {
      alert("티커를 입력하세요.");
      return false;
    }

    if (!form.stcknm.trim()) {
      alert("주식명을 입력하세요.");
      return false;
    }

    return true;
  };

  // ===============================
  // 저장
  // ===============================
  const save = async () => {

    if (!validateForm()) {
      return;
    }

    try {

      const res = editingId
        ? await stockService.updateStock(editingId, form)
        : await stockService.createStock(form);

      alert(res.data.message ?? "저장되었습니다.");

      setForm(initialForm);
      setEditingId(null);

      await loadStocks(1);

    } catch (err) {

      console.error(err);

      alert("저장 실패");
    }
  };

  const edit = (stock) => {
    setEditingId(stock.stckinfo_no);
    setForm({
      ntncd: stock.ntncd || "",
      stcktea: stock.stcktea || "",
      stcknm: stock.stcknm || "",
      alctn: stock.alctn || "",
      useyn: stock.useyn || "Y",
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(initialForm);
  };

  // ===============================
  // 삭제
  // ===============================
  const remove = async (id) => {

    if (
      !window.confirm(
        "삭제하시겠습니까?"
      )
    ) {
      return;
    }

    try {

      await stockService.deleteStock(id);

      alert("삭제되었습니다.");

      await loadStocks(page);

    } catch (err) {

      console.error(err);

      alert("삭제 실패");
    }
  };

  // ===============================
  // 초기화
  // ===============================
  const reset = async () => {

    try {

      await stockService.resetStock();

      setForm(initialForm);
      setEditingId(null);
      setSearchNtncd("");
      setSearchStcktea("");
      setSearchAlctn("");
      setSearchStcknm("");
      setSearchUseyn("Y");

      await loadStocks(1, {
        ntncd: "",
        stcktea: "",
        alctn: "",
        stcknm: "",
        useyn: "Y",
      });

    } catch (err) {

      console.error(err);

      alert("초기화 실패");
    }
  };

  // ===============================
  // 검색
  // ===============================
  const handleSearch = () => {
    loadStocks(1);
  };

  // ===============================
  // 테이블 데이터
  // ===============================
  const computedStocks = useMemo(() => {
    return stocks.map((stock, index) => ({
      ...stock,
      row_index:
        (page - 1) * PAGE_SIZE +
        index +
        1,
    }));
  }, [stocks, page]);

  // ===============================
  // 테이블 헤더
  // ===============================
  const headers = useMemo(
    () => [
      {
        key: "row_index",
        label: "순번",
      },
      {
        key: "ntncd",
        label: "국가코드",
      },
      {
        key: "stcktea",
        label: "티커",
      },
      {
        key: "stcknm",
        label: "주식명",
      },
      {
        key: "price",
        label: "현재가",
        render: (value, row) =>
          value === null || value === undefined
            ? "미조회"
            : `${Number(value).toLocaleString()} ${row.currency ?? ""}`,
      },
      {
        key: "change",
        label: "전일 대비",
        render: (_value, row) => {
          if (row.price === null || row.price === undefined || row.previous_close === null || row.previous_close === undefined) {
            return "-";
          }

          const change = Number(row.price) - Number(row.previous_close);
          if (change > 0) {
            return createElement(
              "span",
              { style: { color: "#d32f2f" } },
              `▲ ${change.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
            );
          }

          if (change < 0) {
            return createElement(
              "span",
              { style: { color: "#1976d2" } },
              `▼ ${Math.abs(change).toLocaleString(undefined, { maximumFractionDigits: 2 })}`
            );
          }

          return "0";
        },
      },
      {
        key: "alctn",
        label: "배당주기",
      },
      {
        key: "useyn",
        label: "사용여부",
        render: (value) =>
          value === "Y"
            ? "사용"
            : "미사용",
      },
    ],
    []
  );

  // ===============================
  // 반환
  // ===============================
  return {
    nations,

    form,
    setForm,

    searchNtncd,
    setSearchNtncd,
    searchStcktea,
    setSearchStcktea,
    searchAlctn,
    setSearchAlctn,
    searchStcknm,
    setSearchStcknm,
    searchUseyn,
    setSearchUseyn,

    page,
    total,
    pageSize: PAGE_SIZE,

    computedStocks,
    headers,
    editingId,

    save,
    edit,
    cancelEdit,
    remove,
    reset,

    handleSearch,
    loadStocks,
  };
}