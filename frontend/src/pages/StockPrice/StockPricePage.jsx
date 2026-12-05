/**
 * StockPrice 화면의 데이터 흐름과 사용자 동작을 연결한다.
 */

import { useEffect, useState } from "react";
import { Clock3, RefreshCw, Save, Search, TrendingUp } from "lucide-react";
import { stockPriceService } from "../../api/stock-price/stockPriceApi";
import { nationService } from "../../api/nation/nationApi";
import { CommonExcelDownloadButton, CommonPagination } from "../../components";
import { formatCurrency, getTodayDateString } from "../../utils/comUtils";

/** 시세 조회 시각을 화면 표시 형식으로 변환한다. */
const formatFetchedAt = (value) => {
  if (!value) return "-";
  const text = String(value).replace("T", " ");
  const date = text.slice(0, 10);
  const hour = text.slice(11, 13);
  const seconds = text.slice(17, 19);
  return hour && seconds ? `${date} ${hour}:${seconds}` : text;
};

/** 주가 화면에 필요한 UI 또는 상태 기능을 제공한다. */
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
  const [exchangeRate, setExchangeRate] = useState(null);
  const [exchangeRateLoading, setExchangeRateLoading] = useState(false);
  const [exchangeRateError, setExchangeRateError] = useState("");
  const [scheduleType, setScheduleType] = useState("HOURLY_INTERVAL");
  const [intervalHours, setIntervalHours] = useState("5");
  const [scheduleHour, setScheduleHour] = useState("0");
  const [scheduleMinute, setScheduleMinute] = useState("55");
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleMessage, setScheduleMessage] = useState("");
  const [scheduleError, setScheduleError] = useState("");

  /** 주가 데이터를 조회하거나 불러온다. */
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

  const loadLatestExchangeRate = async () => {
    try {
      const response = await stockPriceService.getLatestExchangeRate();
      const rate = response.data?.rate;
      setExchangeRate(rate == null ? null : Number(rate));
      setExchangeRateError("");
    } catch (error) {
      console.error(error);
      setExchangeRateError("환율 정보를 불러오지 못했습니다.");
    }
  };

  useEffect(() => {
    let isMounted = true;

    stockPriceService.getPrices(1, 10, {
      start_date: "",
      end_date: getTodayDateString(),
      ntncd: "",
      stcknm: "",
    })
      .then((response) => {
        if (!isMounted) return;
        setPrices(Array.isArray(response.data?.data) ? response.data.data : []);
        setTotal(Number(response.data?.total || 0));
        setPage(Number(response.data?.page || 1));
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error(error);
        alert("주가 이력 조회에 실패했습니다.");
      });

    stockPriceService.getLatestExchangeRate()
      .then((response) => {
        if (!isMounted) return;
        const rate = response.data?.rate;
        setExchangeRate(rate == null ? null : Number(rate));
        setExchangeRateError("");
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error(error);
        setExchangeRateError("환율 정보를 불러오지 못했습니다.");
      });

    stockPriceService.getSchedule()
      .then((response) => {
        if (isMounted) {
          if (response.data?.schedule_type) {
            setScheduleType(response.data.schedule_type);
            setIntervalHours(String(response.data.interval_hours ?? 5));
            setScheduleHour(String(response.data.run_hour ?? 0));
            setScheduleMinute(String(response.data.run_minute ?? 55));
          }
          setScheduleError("");
        }
      })
      .catch((error) => {
        if (isMounted) {
          console.error(error);
          setScheduleError(error.message || "주가 스케줄을 불러오지 못했습니다.");
        }
      })
      .finally(() => {
        if (isMounted) setScheduleLoading(false);
      });

    nationService.getNations()
      .then((response) => {
        if (isMounted) {
          setNations(Array.isArray(response.data) ? response.data : []);
        }
      })
      .catch((error) => {
        if (isMounted) console.error(error);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSaveSchedule = async () => {
    setScheduleSaving(true);
    setScheduleMessage("");
    setScheduleError("");
    try {
      const response = await stockPriceService.saveSchedule({
        schedule_type: scheduleType,
        interval_hours: Number(intervalHours),
        run_hour: Number(scheduleHour),
        run_minute: Number(scheduleMinute),
      });
      setScheduleMessage(response.data?.message || "주가 스케줄을 저장했습니다.");
    } catch (error) {
      console.error(error);
      setScheduleError(error.message || "주가 스케줄 저장에 실패했습니다.");
    } finally {
      setScheduleSaving(false);
    }
  };

  /** 현재 조건으로 주가 데이터를 검색한다. */
  const handleSearch = () => {
    if (filters.start_date && filters.end_date && filters.start_date > filters.end_date) {
      alert("시작일은 종료일보다 늦을 수 없습니다.");
      return;
    }
    setAppliedFilters(filters);
    loadPrices(1, filters);
  };

  /** 주가 화면의 사용자 동작을 처리한다. */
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

  /** 주가 기능의 sync prices 동작을 처리한다. */
  const syncPrices = async () => {
    setLoading(true);
    try {
      const response = await stockPriceService.syncPrices();
      if (response.data?.result !== "success") {
        throw new Error(response.data?.message || "주가 갱신 실패");
      }
      await loadPrices(page, appliedFilters);
      await loadLatestExchangeRate();
      alert(response.data.message);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || error.message || "주가 갱신에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const syncExchangeRate = async () => {
    setExchangeRateLoading(true);
    try {
      const response = await stockPriceService.syncExchangeRate();
      if (response.data?.result !== "success") {
        throw new Error(response.data?.message || "환율 갱신 실패");
      }
      await loadLatestExchangeRate();
      alert(response.data.message);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || error.message || "환율 갱신에 실패했습니다.");
    } finally {
      setExchangeRateLoading(false);
    }
  };

  const exportHeaders = [
    { key: "country", label: "국가별" },
    { key: "fetchedAt", label: "조회 시각" },
    { key: "stockName", label: "주식명" },
    { key: "price", label: "현재가" },
    { key: "previousClose", label: "전일 종가" },
  ];

  /** 주가 데이터를 조회하거나 불러온다. */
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
      price: row.price == null ? "미조회" : formatCurrency(row.price, row.ntnnm || row.ntncd || row.currency),
      previousClose: row.previous_close == null ? "-" : formatCurrency(row.previous_close, row.ntnnm || row.ntncd || row.currency),
    }));
  };

  const cronExpression = scheduleType === "HOURLY_INTERVAL"
    ? `0 ${Number(scheduleMinute)} */${Number(intervalHours)} * * *`
    : `0 ${Number(scheduleMinute)} ${Number(scheduleHour)} * * *`;

  return (
    <div className="admin-page-layout admin-list-layout">
      <header className="stock-price-page-heading">
        <div>
          <h2>주가 스케줄</h2>
          <p>자동 수집 주기를 설정하고 최신 시장 데이터를 관리합니다.</p>
        </div>
        <span className="stock-price-page-badge">시장 데이터</span>
      </header>

      <div className="m3-card stock-price-schedule">
        <div className="stock-price-schedule__header">
          <div className="stock-price-schedule__title">
            <span className="stock-price-schedule__icon">
              <Clock3 aria-hidden="true" size={19} />
            </span>
            <div>
              <h3>자동 갱신 설정</h3>
              <p>주가와 환율 데이터를 조회할 실행 주기를 설정합니다.</p>
            </div>
          </div>
          <span className="stock-price-schedule__badge">실행 주기</span>
        </div>
        <div className="stock-price-schedule__builder-row">
          <div className="stock-price-schedule__field">
            <label htmlFor="stock-price-schedule-type">반복 방식</label>
            <select
              id="stock-price-schedule-type"
              className="input"
              value={scheduleType}
              onChange={(event) => {
                setScheduleType(event.target.value);
                setScheduleMessage("");
              }}
            >
              <option value="HOURLY_INTERVAL">시간 간격 (매 N시간)</option>
              <option value="DAILY">매일 특정 시간</option>
            </select>
          </div>

          <div className="stock-price-schedule__field">
            {scheduleType === "HOURLY_INTERVAL" ? (
              <>
                <label htmlFor="stock-price-schedule-interval">시간 간격</label>
                <select
                  id="stock-price-schedule-interval"
                  className="input"
                  value={intervalHours}
                  onChange={(event) => {
                    setIntervalHours(event.target.value);
                    setScheduleMessage("");
                  }}
                >
                  {Array.from({ length: 12 }, (_, index) => index + 1).map((value) => (
                    <option key={value} value={value}>{value}시간마다</option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <label htmlFor="stock-price-schedule-hour">실행 시</label>
                <select
                  id="stock-price-schedule-hour"
                  className="input"
                  value={scheduleHour}
                  onChange={(event) => {
                    setScheduleHour(event.target.value);
                    setScheduleMessage("");
                  }}
                >
                  {Array.from({ length: 24 }, (_, value) => (
                    <option key={value} value={value}>{String(value).padStart(2, "0")}시</option>
                  ))}
                </select>
              </>
            )}
          </div>

          <div className="stock-price-schedule__field">
            <label htmlFor="stock-price-schedule-minute">실행 분</label>
            <select
              id="stock-price-schedule-minute"
              className="input"
              value={scheduleMinute}
              onChange={(event) => {
                setScheduleMinute(event.target.value);
                setScheduleMessage("");
              }}
            >
              {Array.from({ length: 60 }, (_, value) => (
                <option key={value} value={value}>{String(value).padStart(2, "0")}분</option>
              ))}
            </select>
          </div>
        </div>

        <div className="stock-price-schedule__preview">
          <div className="stock-price-schedule__preview-item">
            <span className="stock-price-schedule__preview-label">
              생성된 스케줄 표현식 (Cron)
            </span>
            <code className="stock-price-schedule__cron">{cronExpression}</code>
          </div>
          <div className="stock-price-schedule__preview-item">
            <span className="stock-price-schedule__preview-label">실행 요약</span>
            <div className="stock-price-schedule__summary">
              {scheduleType === "HOURLY_INTERVAL" ? (
                <>
                  <strong>{intervalHours}시간마다</strong> (매시{" "}
                  <strong>{String(scheduleMinute).padStart(2, "0")}분</strong>) 실행됩니다.
                </>
              ) : (
                <>
                  매일{" "}
                  <strong>
                    {String(scheduleHour).padStart(2, "0")}:
                    {String(scheduleMinute).padStart(2, "0")}
                  </strong>
                  에 실행됩니다.
                </>
              )}
            </div>
          </div>
        </div>

        <div className="stock-price-schedule__actions">
          <button
            className="btn btn-primary stock-price-schedule__submit"
            type="button"
            onClick={handleSaveSchedule}
            disabled={scheduleSaving || scheduleLoading}
          >
            {scheduleSaving ? (
              <RefreshCw aria-hidden="true" size={16} className="animate-spin" />
            ) : (
              <Save aria-hidden="true" size={16} />
            )}
            {scheduleSaving ? "저장 중..." : "설정 저장"}
          </button>
        </div>
        {scheduleError && (
          <p className="stock-price-schedule__status error" role="alert">{scheduleError}</p>
        )}
        {scheduleMessage && (
          <p className="stock-price-schedule__status success" role="status">{scheduleMessage}</p>
        )}
      </div>

      <div className="m3-card stock-price-exchange-rate">
        <span className="stock-price-exchange-rate__icon">
          <TrendingUp aria-hidden="true" size={20} />
        </span>
        <div className="stock-price-exchange-rate__content">
          <span className="stock-price-exchange-rate__label">USD/KRW 환율</span>
          <strong className="stock-price-exchange-rate__value">
            {exchangeRate == null
              ? "—"
              : `${exchangeRate.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}원`}
          </strong>
          {exchangeRateError ? (
            <span className="stock-price-exchange-rate__error" role="alert">
              {exchangeRateError}
            </span>
          ) : (
            <span className="stock-price-exchange-rate__note">
              {exchangeRate == null ? "저장된 환율 정보가 없습니다." : "최근 저장된 환율"}
            </span>
          )}
        </div>
        <button
          className="btn btn-refresh"
          type="button"
          onClick={syncExchangeRate}
          disabled={exchangeRateLoading || loading}
        >
          <RefreshCw
            aria-hidden="true"
            size={16}
            className={exchangeRateLoading ? "animate-spin" : ""}
          />
          {exchangeRateLoading ? "갱신 중..." : "환율 갱신"}
        </button>
      </div>

      <div className="m3-card search-section">
        <h3><Search aria-hidden="true" size={17} /> 주가 검색</h3>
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

      <div className="m3-card result-section">
        <div className="table-header-panel">
          <h3>주가 이력 (총 {total}건 / {page}페이지)</h3>
          <div className="stock-price-history-actions">
            <CommonExcelDownloadButton
              rows={prices}
              headers={exportHeaders}
              fetchRows={fetchAllPricesForExport}
              fileName={`주가이력_${new Date().toISOString().slice(0, 10)}.xlsx`}
              sheetName="주가이력"
              disabled={loading || total === 0}
            />
            <button
              className="btn btn-refresh"
              type="button"
              onClick={syncPrices}
              disabled={loading || exchangeRateLoading}
            >
              <RefreshCw
                aria-hidden="true"
                size={16}
                className={loading ? "animate-spin" : ""}
              />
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
                  <td>{row.price == null ? "미조회" : formatCurrency(row.price, row.ntnnm || row.ntncd || row.currency)}</td>
                  <td>{row.previous_close == null ? "-" : formatCurrency(row.previous_close, row.ntnnm || row.ntncd || row.currency)}</td>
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
