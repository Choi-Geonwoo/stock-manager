/**
 * Balance 화면의 사용자 인터페이스를 렌더링한다.
 */

import { useMemo, useState } from "react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import CommonTable from "../../components/CommonTable";
import CommonExcelDownloadButton from "../../components/excel/CommonExcelDownloadButton";
import CommonModal from "../../components/CommonModal";
import {
    formatCurrency,
    getCurrencyCodeByNation,
} from "../../utils/comUtils";

/** 잔고 기능의 is korean listed stock 동작을 처리한다. */
const isKoreanListedStock = (row) => {
    const stockName = String(row?.stcknm || "");
    return getCurrencyCodeByNation(row?.ntnnm || row?.ntncd) === "KRW"
        || /^(TIGER|KODEX|ACE|PLUS)\b/.test(stockName);
};

/**
 * 잔고 요약과 종목별 배당·보유 상세를 표시한다.
 * @param {object} props 잔고 데이터와 표 작업 콜백
 */
export default function BalanceView({
    balanceList,
    loading,
    dividendRecoveryByStock = []
}) {
    const [searchTerm, setSearchTerm] = useState("");
        const [countryFilter, setCountryFilter] = useState("all");
        const [sortBy, setSortBy] = useState("country");
        const [selectedStock, setSelectedStock] = useState(null);

        const headers = [
        {
            key: "ntnnm",
            label: "국가"
        },
        {
            key: "stcknm",
            label: "종목명"
        },
        {
            key: "buy_cnt",
            label: "매수"
        },
        {
            key: "sell_cnt",
            label: "매도"
        },
        {
            key: "balance",
            label: "수량"
        },
        {
            key: "current_price",
                        label: "현재가",
                        /** 현재 행의 값을 국가별 통화로 표시한다. */
                        render: (value, row) => value == null ? "미조회" : formatCurrency(value, row.ntnnm || row.ntncd || row.currency)
        },
        {
            key: "avg_dlngamt",
            label: "평균 배당금",
            /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
            render: (value, row) => formatCurrency(value, row.ntnnm || row.ntncd || row.currency)
        },
        {
            key: "sum_dlngamt",
            label: "누적 배당금",
            /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
            render: (value, row) => formatCurrency(value, row.ntnnm || row.ntncd || row.currency)
        },
        {
            key: "recovery_rate",
            label: "회수율",
            /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
            render: (_value, row) => {
                const recovery = dividendRecoveryByStock.find(
                    ({ country, stockName }) =>
                        country === row.ntnnm && stockName === row.stcknm
                );

                return recovery?.investment > 0
                    ? `${((Number(row.sum_dlngamt || 0) / recovery.investment) * 100).toFixed(2)}%`
                    : "데이터 없음";
            }
        }
    ];

        const summary = useMemo(() => {
            const safeList = Array.isArray(balanceList) ? balanceList : [];

            const totalHoldingCount = safeList.reduce((sum, row) => sum + Number(row.balance || 0), 0);
            const dividendByCountry = safeList.reduce((result, row) => {
                const country = row.ntnnm || "기타";
                if (!result[country]) {
                    result[country] = { total: 0, averageTotal: 0, count: 0 };
                }

                result[country].total += Number(row.sum_dlngamt || 0);
                result[country].averageTotal += Number(row.avg_dlngamt || 0);
                result[country].count += 1;
                return result;
            }, {});

            const dividendSummaries = Object.entries(dividendByCountry).map(([country, values]) => ({
                country,
                total: values.total,
                average: values.count > 0 ? values.averageTotal / values.count : 0,
            }));
            const countryCount = new Set(safeList.map((row) => row.ntnnm).filter(Boolean)).size;

            return {
                totalHoldingCount,
                dividendSummaries,
                countryCount
            };
        }, [balanceList]);

    const stockDividendData = useMemo(() => {
        const safeList = Array.isArray(balanceList) ? balanceList : [];

        const grouped = safeList.reduce((acc, row) => {
            const dividend = Number(row.sum_dlngamt);
            if (!Number.isFinite(dividend) || dividend <= 0) {
                return acc;
            }

            const stockName = row.stcknm || "기타";
            if (!acc[stockName]) {
                acc[stockName] = { korea: 0, usa: 0 };
            }

            if (isKoreanListedStock(row)) {
                acc[stockName].korea += dividend;
            } else {
                acc[stockName].usa += dividend;
            }
            return acc;
        }, {});

        return Object.entries(grouped)
            .map(([name, { korea, usa }]) => ({
                name,
                korea: korea || null,
                usa: usa || null,
            }))
            .sort((a, b) => (b.korea + b.usa) - (a.korea + a.usa));
    }, [balanceList]);

    const countryOptions = useMemo(() => {
        const uniqueCountries = [...new Set((Array.isArray(balanceList) ? balanceList : []).map((row) => row.ntnnm).filter(Boolean))];
        return uniqueCountries.sort((a, b) => a.localeCompare(b, "ko"));
    }, [balanceList]);

    const filteredBalanceList = useMemo(() => {
        const safeList = Array.isArray(balanceList) ? balanceList : [];
        const keyword = searchTerm.trim().toLowerCase();

        let result = [...safeList];

        if (keyword) {
            result = result.filter((row) => {
                const stockName = String(row.stcknm || "").toLowerCase();
                return stockName.includes(keyword);
            });
        }

        if (countryFilter !== "all") {
            result = result.filter((row) => row.ntnnm === countryFilter);
        }

        result.sort((a, b) => {
            switch (sortBy) {
                case "balance_desc":
                    return Number(b.balance || 0) - Number(a.balance || 0);
                case "dividend_desc":
                    return Number(b.sum_dlngamt || 0) - Number(a.sum_dlngamt || 0);
                case "country":
                    return (isKoreanListedStock(a) ? 0 : 1) - (isKoreanListedStock(b) ? 0 : 1)
                        || String(a.stcknm || "").localeCompare(String(b.stcknm || ""), "ko");
                default:
                    return String(a.stcknm || "").localeCompare(String(b.stcknm || ""), "ko");
            }
        });

        return result;
    }, [balanceList, searchTerm, countryFilter, sortBy]);

    const selectedRecovery = selectedStock
        ? dividendRecoveryByStock.find(
            ({ country, stockName }) =>
                country === selectedStock.ntnnm && stockName === selectedStock.stcknm
        )
        : null;

    const downloadButton = (
        <CommonExcelDownloadButton
            rows={filteredBalanceList}
            headers={headers}
            fileName={`보유_종목_현황_${new Date().toISOString().slice(0, 10)}.xlsx`}
            sheetName="보유종목"
            disabled={loading || filteredBalanceList.length === 0}
        />
    );

    if (loading) {
        return (
            <>
                <header className="balance-page-heading">
                    <h2>잔고 관리</h2>
                    {downloadButton}
                </header>
                <div className="m3-card result-section">조회 중...</div>
            </>
        );
    }

    return (
        <>
            <header className="balance-page-heading">
                <h2>잔고 관리</h2>
                {downloadButton}
            </header>
            <div className="m3-card result-section">
                <div className="balance-summary-grid">
                    <div className="balance-summary-card">
                        <span className="balance-summary-label">총 보유 수량</span>
                        <strong>{summary.totalHoldingCount.toLocaleString()}</strong>
                    </div>
                    <div className="balance-summary-card">
                        <span className="balance-summary-label">총 배당금</span>
                        {summary.dividendSummaries.length > 0 ? summary.dividendSummaries.map((item) => (
                            <strong key={`total-${item.country}`}>
                                {item.country}: {formatCurrency(item.total, item.country)}
                            </strong>
                        )) : <strong>데이터 없음</strong>}
                    </div>
                    <div className="balance-summary-card">
                        <span className="balance-summary-label">평균 배당금</span>
                        {summary.dividendSummaries.length > 0 ? summary.dividendSummaries.map((item) => (
                            <strong key={`average-${item.country}`}>
                                {item.country}: {formatCurrency(item.average, item.country)}
                            </strong>
                        )) : <strong>데이터 없음</strong>}
                    </div>
                    <div className="balance-summary-card">
                        <span className="balance-summary-label">보유 국가</span>
                        <strong>{summary.countryCount}개</strong>
                    </div>
                </div>

                <div className="m3-card search-section">
                    <h3>보유 종목 검색</h3>
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="balance-country">국가</label>
                            <select
                                id="balance-country"
                                className="input"
                                value={countryFilter}
                                onChange={(e) => setCountryFilter(e.target.value)}
                            >
                                <option value="all">선택</option>
                                {countryOptions.map((country) => (
                                    <option key={country} value={country}>{country}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="balance-sort">정렬</label>
                            <select
                                id="balance-sort"
                                className="input"
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                            >
                                <option value="country">국가순</option>
                                <option value="name">종목명순</option>
                                <option value="balance_desc">수량 많은 순</option>
                                <option value="dividend_desc">배당금 많은 순</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="balance-search">주식명</label>
                            <input
                                id="balance-search"
                                className="input"
                                type="text"
                                placeholder="주식명"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="form-actions">
                        <button
                            type="button"
                            className="btn btn-reset"
                            onClick={() => {
                                setSearchTerm("");
                                setCountryFilter("all");
                                setSortBy("country");
                            }}
                        >
                            초기화
                        </button>
                    </div>
                </div>

                <div className="table-header-panel">
                    <h3>보유 종목 목록 ({filteredBalanceList.length}건)</h3>
                </div>

                {stockDividendData.length > 0 && (
                    <div className="m3-card" style={{ marginBottom: 20, padding: 20 }}>
                        <h3 style={{ marginBottom: 16 }}>종목별 누적 배당금</h3>
                        <div style={{ width: "100%", height: 260 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stockDividendData} margin={{ top: 8, right: 12, left: 12, bottom: 8 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                                    <YAxis yAxisId="korea" orientation="left" tick={{ fontSize: 12 }} />
                                    <YAxis yAxisId="usa" orientation="right" tick={{ fontSize: 12 }} />
                                    <Tooltip
                                        formatter={(value, name) => [
                                            formatCurrency(value, name === "미국" ? "미국" : "한국"),
                                            name,
                                        ]}
                                    />
                                    <Bar dataKey="korea" name="한국" yAxisId="korea" fill="#ef4444" radius={[8, 8, 0, 0]} />
                                    <Bar dataKey="usa" name="미국" yAxisId="usa" fill="#2563eb" radius={[8, 8, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}

                <CommonTable
                    headers={headers}
                    rows={filteredBalanceList}
                    rowKey="stcknm"
                    onRowClick={(row) => setSelectedStock(row)}
                />

                <CommonModal
                    open={Boolean(selectedStock)}
                    title={`${selectedStock?.stcknm || "종목"} 상세 정보`}
                    onClose={() => setSelectedStock(null)}
                >
                    {selectedStock && (
                        <div style={{ display: "grid", gap: 12 }}>
                            <div className="detail-row">
                                <span>국가</span>
                                <strong>{selectedStock.ntnnm}</strong>
                            </div>
                            <div className="detail-row">
                                <span>종목명</span>
                                <strong>{selectedStock.stcknm}</strong>
                            </div>
                            <div className="detail-row">
                                <span>매수 수량</span>
                                <strong>{Number(selectedStock.buy_cnt || 0).toLocaleString()}주</strong>
                            </div>
                            <div className="detail-row">
                                <span>매도 수량</span>
                                <strong>{Number(selectedStock.sell_cnt || 0).toLocaleString()}주</strong>
                            </div>
                            <div className="detail-row">
                                <span>보유 수량</span>
                                <strong>{Number(selectedStock.balance || 0).toLocaleString()}주</strong>
                            </div>
                            <div className="detail-row">
                                <span>평균 배당금</span>
                                <strong>{formatCurrency(selectedStock.avg_dlngamt, selectedStock.ntnnm || selectedStock.ntncd || selectedStock.currency)}</strong>
                            </div>
                            <div className="detail-row">
                                <span>누적 배당금</span>
                                <strong>{formatCurrency(selectedStock.sum_dlngamt, selectedStock.ntnnm || selectedStock.ntncd || selectedStock.currency)}</strong>
                            </div>
                            <div className="detail-row">
                                <span>투자 금액</span>
                                <strong>
                                    {formatCurrency(selectedRecovery?.investment || 0, selectedStock.ntnnm || selectedStock.ntncd || selectedStock.currency)}
                                </strong>
                            </div>
                            <div className="detail-row">
                                <span>회수율</span>
                                <strong>
                                    {selectedRecovery?.investment > 0
                                        ? `${((Number(selectedStock.sum_dlngamt || 0) / selectedRecovery.investment) * 100).toFixed(2)}%`
                                        : "데이터 없음"}
                                </strong>
                            </div>
                        </div>
                    )}
                </CommonModal>
            </div>
        </>
    );
}