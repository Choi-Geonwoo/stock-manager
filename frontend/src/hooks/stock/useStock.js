/**
 * 주식 화면의 상태와 사용자 동작을 관리한다.
 */

import { createElement, useEffect, useMemo, useState, useCallback } from "react";
import { stockService } from "../../api/stock/stockApi";
import { nationService } from "../../api/nation/nationApi";
import { formatCurrency, formatRecordedAt } from "../../utils/comUtils";

const PAGE_SIZE = 10;

const initialForm = {
  ntncd: "",
  stcktea: "",
  stcknm: "",
  alctn: "",
  useyn: "Y",
};

/** 주식 화면에 필요한 UI 또는 상태 기능을 제공한다. */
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
  /** 주식 기능의 validate form 동작을 처리한다. */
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
  /** 입력값을 확인하고 주식 데이터를 등록한다. */
  const save = async () => {

    if (!validateForm()) {
      return false;
    }

    try {

      const res = editingId
        ? await stockService.updateStock(editingId, form)
        : await stockService.createStock(form);

      alert(res.data.message ?? "저장되었습니다.");

      setForm(initialForm);
      setEditingId(null);

      await loadStocks(1);
      return true;

    } catch (err) {

      console.error(err);

      alert("저장 실패");
      return false;
    }
  };

  /** 선택한 주식 데이터를 수정한다. */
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

  /** 주식 입력 또는 검색 상태를 초기화한다. */
  const cancelEdit = () => {
    setEditingId(null);
    setForm(initialForm);
  };

  // ===============================
  // 삭제
  // ===============================
  /** 식별한 주식 데이터를 삭제한다. */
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
  /** 주식 입력 또는 검색 상태를 초기화한다. */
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
  /** 현재 조건으로 주식 데이터를 검색한다. */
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
        /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
        render: (value, row) =>
          value === null || value === undefined
            ? "미조회"
            : formatCurrency(value, row.currency || row.ntnnm || row.ntncd),
      },
      {
        key: "price_fetched_at",
        label: "시세 수집 시각",
        render: formatRecordedAt,
      },
      {
        key: "change",
        label: "전일 대비",
        /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
        render: (_value, row) => {
          if (row.price === null || row.price === undefined || row.previous_close === null || row.previous_close === undefined) {
            return "-";
          }

          const change = Number(row.price) - Number(row.previous_close);
          if (change > 0) {
            return createElement(
              "span",
              { style: { color: "#d32f2f" } },
              `▲ ${formatCurrency(change, row.currency || row.ntnnm || row.ntncd)}`
            );
          }

          if (change < 0) {
            return createElement(
              "span",
              { style: { color: "#1976d2" } },
              `▼ ${formatCurrency(Math.abs(change), row.currency || row.ntnnm || row.ntncd)}`
            );
          }

          return formatCurrency(0, row.currency || row.ntnnm || row.ntncd);
        },
      },
      {
        key: "alctn",
        label: "배당주기",
      },
      {
        key: "useyn",
        label: "사용여부",
        /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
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
