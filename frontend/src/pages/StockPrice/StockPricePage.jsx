import { useEffect, useState } from "react";
import { stockPriceService } from "../../api/stock-price/stockPriceApi";
import { nationService } from "../../api/nation/nationApi";
import { CommonExcelDownloadButton, CommonPagination } from "../../components";
import { formatCurrency, getTodayDateString } from "../../utils/comUtils";

const formatFetchedAt = (value) => {
  if (!value) return "-";
  const text = String(value).replace("T", " ");
  const date = text.slice(0, 10);
  const hour = text.slice(11, 13);
  const seconds = text.slice(17, 19);
  return hour && seconds ? `${date} ${hour}:${seconds}` : text;
};

export default function StockPricePage() {
  const [prices, setPrices] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;
  const [nations, setNations] = useState([]);
  const [filters, setFilters] = useState({
    start_date: "",
    end_date: getTodayDateString(),
    ntncd: "",
    stcknm: "",
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [loading, setLoading] = useState(false);

  const loadPrices = async (currentPage = 1, searchFilters = appliedFilters) => {
    try {
      const response = await stockPriceService.getPrices(currentPage, pageSize, searchFilters);
      setPrices(Array.isArray(response.data?.data) ? response.data.data : []);
      setTotal(Number(response.data?.total || 0));
      setPage(Number(response.data?.page || currentPage));
    } catch (error) {
      console.error(error);
      alert("주가 이력 조회에 실패했습니다.");
    }
  };

  useEffect(() => {
    loadPrices();
    nationService.getNations()
      .then((response) => setNations(Array.isArray(response.data) ? response.data : []))
      .catch((error) => console.error(error));
  }, []);

  const handleSearch = () => {
    if (filters.start_date && filters.end_date && filters.start_date > filters.end_date) {
      alert("시작일은 종료일보다 늦을 수 없습니다.");
      return;
    }
    setAppliedFilters(filters);
    loadPrices(1, filters);
  };

  const handleReset = () => {
    const initialFilters = {
      start_date: "",
      end_date: getTodayDateString(),
      ntncd: "",
      stcknm: "",
    };
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
    loadPrices(1, initialFilters);
  };

  const syncPrices = async () => {
    setLoading(true);
    try {
      const response = await stockPriceService.syncPrices();
      if (response.data?.result !== "success") {
        throw new Error(response.data?.message || "주가 갱신 실패");
      }
      await loadPrices(page, appliedFilters);
      alert(response.data.message);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || error.message || "주가 갱신에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const exportHeaders = [
    { key: "country", label: "국가별" },
    { key: "fetchedAt", label: "조회 시각" },
    { key: "stockName", label: "주식명" },
    { key: "price", label: "현재가" },
    { key: "previousClose", label: "전일 종가" },
  ];

  const fetchAllPricesForExport = async () => {
    const exportSize = 100;
    const firstResponse = await stockPriceService.getPrices(1, exportSize, appliedFilters);
    const firstData = firstResponse.data || {};
    const allRows = [...(Array.isArray(firstData.data) ? firstData.data : [])];
    const totalPages = Math.ceil(Number(firstData.total || 0) / exportSize);

    for (let exportPage = 2; exportPage <= totalPages; exportPage += 1) {
      const response = await stockPriceService.getPrices(exportPage, exportSize, appliedFilters);
      if (Array.isArray(response.data?.data)) {
        allRows.push(...response.data.data);
      }
    }

    return allRows.map((row) => ({
      country: row.ntnnm || "-",
      fetchedAt: formatFetchedAt(row.fetched_at),
      stockName: row.stcknm || "",
      price: row.price == null ? "미조회" : formatCurrency(row.price, row.ntnnm),
      previousClose: row.previous_close == null ? "-" : formatCurrency(row.previous_close, row.ntnnm),
    }));
  };

  return (
    <div className="admin-page-layout">
      <h2>주가 조회</h2>

      <div className="m3-card search-section">
        <h3>주가 검색</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="stock-price-start-date">시작일</label>
            <input
              id="stock-price-start-date"
              className="input"
              type="date"
              value={filters.start_date}
              onChange={(event) => setFilters({ ...filters, start_date: event.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="stock-price-end-date">종료일</label>
            <input
              id="stock-price-end-date"
              className="input"
              type="date"
              value={filters.end_date}
              onChange={(event) => setFilters({ ...filters, end_date: event.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="stock-price-country">국가</label>
            <select
              id="stock-price-country"
              className="input"
              value={filters.ntncd}
              onChange={(event) => setFilters({ ...filters, ntncd: event.target.value })}
            >
              <option value="">선택</option>
              {nations.map((nation) => (
                <option key={nation.ntncd} value={nation.ntncd}>{nation.ntncd} - {nation.ntnnm}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="stock-price-name">주식명</label>
            <input
              id="stock-price-name"
              className="input"
              type="text"
              placeholder="주식명"
              value={filters.stcknm}
              onChange={(event) => setFilters({ ...filters, stcknm: event.target.value })}
            />
          </div>
        </div>
        <div className="form-actions">
          <button className="btn btn-search" type="button" onClick={handleSearch}>검색</button>
          <button className="btn btn-reset" type="button" onClick={handleReset}>초기화</button>
        </div>
      </div>

      <div className="m3-card">
        <div className="table-header-panel">
          <h3>주가 이력 (총 {total}건 / {page}페이지)</h3>
          <div style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
            <CommonExcelDownloadButton
              rows={prices}
              headers={exportHeaders}
              fetchRows={fetchAllPricesForExport}
              fileName={`주가이력_${new Date().toISOString().slice(0, 10)}.xlsx`}
              sheetName="주가이력"
              disabled={loading || total === 0}
            />
            <button className="btn btn-refresh" type="button" onClick={syncPrices} disabled={loading}>
              {loading ? "갱신 중..." : "주가 갱신"}
            </button>
          </div>
        </div>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>국가별</th>
                <th>조회 시각</th>
                <th>주식명</th>
                <th>현재가</th>
                <th>전일 종가</th>
              </tr>
            </thead>
            <tbody>
              {prices.length === 0 ? (
                <tr><td colSpan="5" style={{ textAlign: "center" }}>조회된 주가 이력이 없습니다.</td></tr>
              ) : prices.map((row) => (
                <tr key={row.stock_market_price_no}>
                  <td>{row.ntnnm || "-"}</td>
                  <td>{formatFetchedAt(row.fetched_at)}</td>
                  <td>{row.stcknm}</td>
                  <td>{row.price == null ? "미조회" : formatCurrency(row.price, row.ntnnm)}</td>
                  <td>{row.previous_close == null ? "-" : formatCurrency(row.previous_close, row.ntnnm)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <CommonPagination
          page={page}
          total={total}
          pageSize={pageSize}
          onChange={(targetPage) => loadPrices(targetPage, appliedFilters)}
        />
      </div>
    </div>
  );
}
