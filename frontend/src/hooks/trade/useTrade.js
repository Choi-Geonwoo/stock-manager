/**
 * 거래 화면의 상태와 사용자 동작을 관리한다.
 */

import { useEffect, useState } from "react";
import { tradeService } from "../../api/trade/tradeApi";
import { bankService } from "../../api/bank/bankApi";
import { stockService } from "../../api/stock/stockApi";
import { getTodayDateString } from "../../utils/comUtils";

/** 거래 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export function useTrade() {
  const [trades, setTrades] = useState([]);
  const [banks, setBanks] = useState([]);
  const [stocks, setStocks] = useState([]);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;

  const initialSearchState = {
    startDate: "",
    endDate: getTodayDateString(),
    bncd: "",
    stcknm: "",
    clsf: "",
    byngyn: "",
  };

  const initialFormState = {
    dlngymd: getTodayDateString(),
    bncd: "",
    stcktea: "",
    dlngamt: "",
    clsf: "",
    byngyn: "Y",
    stckcnt: "",
    ntnnm: "",
  };

  const [searchForm, setSearchForm] =
    useState(initialSearchState);

  const [form, setForm] =
    useState(initialFormState);
  const [editingId, setEditingId] = useState(null);

  /** 거래 데이터를 조회하거나 불러온다. */
  const loadTrades = async (
    currentPage = 1,
    searchValues = null
  ) => {
    try {
      const activeSearch = searchValues ?? {
        startDate: searchForm.startDate,
        endDate: searchForm.endDate,
        bncd: searchForm.bncd,
        stcknm: searchForm.stcknm,
        clsf: searchForm.clsf,
        byngyn: searchForm.byngyn,
      };

      const hasSearchValues = Object.values(activeSearch).some(
        (value) => String(value ?? "").trim() !== ""
      );

      const res = hasSearchValues
        ? await tradeService.searchTrades({
            page: currentPage,
            size: pageSize,
            ...activeSearch,
          })
        : await tradeService.getTrades(
            currentPage,
            pageSize
          );

      if (
        res.data &&
        Array.isArray(res.data.data)
      ) {
        setTrades(res.data.data);
        setTotal(res.data.total);
        setPage(currentPage);
      } else {
        setTrades([]);
        setTotal(0);
      }
    } catch (err) {
      console.error(err);
      setTrades([]);
      setTotal(0);
    }
  };

  /** 거래 데이터를 조회하거나 불러온다. */
  const loadBanks = async () => {
    try {
      const res =
        await bankService.getBanks();

      if (
        Array.isArray(res.data)
      ) {
        setBanks(res.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  /** 거래 데이터를 조회하거나 불러온다. */
  const loadStocks = async () => {
    try {
      const res =
        await stockService.getStocks(
          1,
          9999
        );

      if (
        res.data &&
        Array.isArray(res.data.data)
      ) {
        setStocks(
          res.data.data
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadTrades(1);
    loadBanks();
    loadStocks();
  }, []);

  /** 현재 조건으로 거래 데이터를 검색한다. */
  const handleSearch = async () => {
    try {
      const params = {
        page: 1,
        size: pageSize,
        ...searchForm,
      };

      const res =
        await tradeService.searchTrades(
          params
        );

      if (
        res.data &&
        Array.isArray(res.data.data)
      ) {
        setTrades(
          res.data.data
        );
        setTotal(
          res.data.total
        );
        setPage(
          res.data.page
        );
      } else {
        setTrades([]);
        setTotal(0);
        setPage(1);
      }
    } catch (err) {
      console.error(err);
      alert(
        "검색 중 오류가 발생했습니다."
      );
    }
  };

  /** 현재 조건으로 거래 데이터를 검색한다. */
  const handleSearchAll =
    () => {
      setSearchForm(
        initialSearchState
      );
      loadTrades(1, initialSearchState);
    };

  /** 입력값을 확인하고 거래 데이터를 등록한다. */
  const save = async () => {
    try {

      if (!validateForm()) {
        return false;
      }

      const res = editingId
        ? await tradeService.updateTrade({
            ...form,
            trade_no: editingId,
          })
        : await tradeService.createTrade(form);

      alert(
        res.data.message ||
          "저장되었습니다."
      );

      setForm(
        initialFormState
      );
      setEditingId(null);

      loadTrades(editingId ? page : 1);
      return true;
    } catch (err) {
      console.error(err);
      alert(
        "저장 중 오류가 발생했습니다."
      );
      return false;
    }
  };

  /** 선택한 거래 데이터를 수정한다. */
  const edit = (trade) => {
    setEditingId(trade.trade_no);
    setForm({
      dlngymd: trade.dlngymd?.length === 8
        ? `${trade.dlngymd.slice(0, 4)}-${trade.dlngymd.slice(4, 6)}-${trade.dlngymd.slice(6, 8)}`
        : trade.dlngymd || "",
      bncd: trade.bncd || "",
      stcktea: trade.stcktea || "",
      dlngamt: String(trade.dlngamt ?? ""),
      clsf: trade.clsf || "",
      byngyn: trade.byngyn || "Y",
      stckcnt: String(trade.stckcnt ?? ""),
      ntnnm: trade.ntnnm || "",
    });
  };

  /** 거래 입력 또는 검색 상태를 초기화한다. */
  const cancelEdit = () => {
    setEditingId(null);
    setForm(initialFormState);
  };

  /** 식별한 거래 데이터를 삭제한다. */
  const remove = async (id) => {
    if (
      !window.confirm(
        "삭제하시겠습니까?"
      )
    )
      return;

    try {
      await tradeService.deleteTrade(
        id
      );

      alert("삭제되었습니다.");
      loadTrades(page);
    } catch (err) {
      console.error(err);
      alert("삭제 실패");
    }
  };

  /** 거래 입력 또는 검색 상태를 초기화한다. */
  const reset = async () => {
    if (
      !window.confirm(
        "데이터 전체를 리셋하시겠습니까?"
      )
    )
      return;

    try {
      await tradeService.resetTrade();

      setForm(
        initialFormState
      );

      loadTrades(1);
    } catch (err) {
      console.error(err);
      alert("초기화 실패");
    }
  };

  const computedTrades =
    trades.map(
      (trade, index) => ({
        ...trade,
        row_index:
          (page - 1) *
            pageSize +
          index +
          1,
      })
    );

  /** 거래 데이터를 조회하거나 불러온다. */
  const fetchAllTradesForDownload = async (searchValues = null) => {
    try {
      const activeSearch = searchValues ?? {
        startDate: searchForm.startDate,
        endDate: searchForm.endDate,
        bncd: searchForm.bncd,
        stcknm: searchForm.stcknm,
        clsf: searchForm.clsf,
        byngyn: searchForm.byngyn,
      };

      const hasSearchValues = Object.values(activeSearch).some(
        (value) => String(value ?? "").trim() !== ""
      );

      const res = hasSearchValues
        ? await tradeService.searchTrades({
            page: 1,
            size: 9999,
            ...activeSearch,
          })
        : await tradeService.getTrades(1, 9999);

      return Array.isArray(res?.data?.data) ? res.data.data : [];
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  // ===============================
  // 입력값 검증
  // ===============================
  /** 거래 기능의 validate form 동작을 처리한다. */
  const validateForm = () => {
    if (!form.dlngymd) {
      alert("거래일을 입력해주세요.");
      return false;
    }

    if (!form.bncd) {
      alert("은행을 선택하세요.");
      return false;
    }

    if (!form.stcktea) {
      alert("종목을 선택하세요.");
      return false;
    }
    if (!form.dlngamt) {
      alert("거래금액을 입력해주세요.");
      return false; 
    }
    if (!form.stckcnt) {
      alert("수량을 입력해주세요.");
      return false;
    }

    if (!form.clsf) {
      alert("거래구분을 선택하세요.");
      return false;
    }
    if (!form.byngyn) {
      alert("매수매도를 선택하세요.");
      return false;
    }

    return true;
  }

  return {
    trades,
    banks,
    stocks,

    page,
    total,
    pageSize,

    searchForm,
    setSearchForm,

    form,
    setForm,
    editingId,

    handleSearch,
    handleSearchAll,

    save,
    edit,
    cancelEdit,
    remove,
    reset,

    loadTrades,

    computedTrades,
    fetchAllTradesForDownload,
  };
}