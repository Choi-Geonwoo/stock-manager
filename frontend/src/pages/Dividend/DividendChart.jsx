/**
 * 배당 월별 차트와 표를 제공한다.
 */

import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
} from "recharts";

import { CommonTable } from "../../components";
import { formatCurrency } from "../../utils/comUtils";

const monthKeys = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const monthLabels = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];
const monthKeyByNumber = {
    "01": "jan",
    "02": "feb",
    "03": "mar",
    "04": "apr",
    "05": "may",
    "06": "jun",
    "07": "jul",
    "08": "aug",
    "09": "sep",
    "10": "oct",
    "11": "nov",
    "12": "dec",
};

const formatAxisAmount = (value, currency) => {
    const compactAmount = new Intl.NumberFormat("ko-KR", {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(value);

    return `${currency === "usd" ? "$" : "₩"}${compactAmount}`;
};

/** 거래금액의 월별 합계와 통화별 추이를 시각화한다. */
export default function DividendChart({ monthlyTable = [], selectedYear = "", selectedMonth = "" }) {
    const normalizedRows = Array.isArray(monthlyTable)
        ? monthlyTable
        : Array.isArray(monthlyTable?.data)
            ? monthlyTable.data
            : [];
    const rows = normalizedRows.map((row) => ({
        ...row,
        total: monthKeys.reduce((sum, key) => sum + (Number(row?.[key]) || 0), 0),
    }));

    const selectedYearText = String(selectedYear || "").trim();
    const selectedMonthText = String(selectedMonth || "").trim();
    const selectedMonthKey = monthKeyByNumber[selectedMonthText] || "";
    const matchingRows = selectedYearText
        ? rows.filter((row) => String(row?.dlngymd ?? "") === selectedYearText)
        : rows;

    const chartData = selectedYearText
        ? (selectedMonthKey ? [selectedMonthKey] : monthKeys).map((monthKey) => {
            const monthIndex = monthKeys.indexOf(monthKey);
            const entry = { month: monthLabels[monthIndex], krw: 0, usd: 0 };

            matchingRows.forEach((row) => {
                const currency = row?.currency === "$" ? "usd" : row?.currency === "₩" ? "krw" : "";
                if (currency) {
                    entry[currency] += Number(row?.[monthKey]) || 0;
                }
            });

            return entry;
        })
        : Object.values(rows.reduce((byYear, row) => {
            const year = String(row?.dlngymd ?? "");
            if (!year) return byYear;

            const entry = byYear[year] || { year, krw: 0, usd: 0 };
            const currency = row?.currency === "$" ? "usd" : row?.currency === "₩" ? "krw" : "";
            if (currency) {
                entry[currency] += Number(selectedMonthKey ? row?.[selectedMonthKey] : row?.total) || 0;
            }
            byYear[year] = entry;
            return byYear;
        }, {})).sort((left, right) => Number(left.year) - Number(right.year));

    const chartXAxisKey = selectedYearText ? "month" : "year";
    const chartTitle = selectedYearText
        ? selectedMonthText
            ? `${selectedYearText}년 ${Number(selectedMonthText)}월 거래금액`
            : `${selectedYearText}년 월별 거래금액 추이`
        : selectedMonthText
            ? `${Number(selectedMonthText)}월 연도별 거래금액 추이`
            : "연도별 거래금액 추이";
    const totals = chartData.reduce((sum, point) => ({
        krw: sum.krw + point.krw,
        usd: sum.usd + point.usd,
    }), { krw: 0, usd: 0 });

    /** 통화 기호를 국가명으로 변환해 월별 합계를 표시한다. */
    const renderCurrency = (value, row) => formatCurrency(value, row.currency);

    const headers = [
        { label: "년도", key: "dlngymd" },
        // { label: "통화", key: "currency" },
        { label: "1월", key: "jan", render: renderCurrency },
        { label: "2월", key: "feb", render: renderCurrency },
        { label: "3월", key: "mar", render: renderCurrency },
        { label: "4월", key: "apr", render: renderCurrency },
        { label: "5월", key: "may", render: renderCurrency },
        { label: "6월", key: "jun", render: renderCurrency },
        { label: "7월", key: "jul", render: renderCurrency },
        { label: "8월", key: "aug", render: renderCurrency },
        { label: "9월", key: "sep", render: renderCurrency },
        { label: "10월", key: "oct", render: renderCurrency },
        { label: "11월", key: "nov", render: renderCurrency },
        { label: "12월", key: "dec", render: renderCurrency },
        { label: "합계", key: "total", render: renderCurrency },
    ];

    return (
        <div className="dividend-chart">
            <section className="dividend-chart-summary" aria-label="조회 기간별 거래금액 합계">
                <article className="dividend-chart-summary-card dividend-chart-summary-card--krw">
                    <span>원화 거래금액 합계</span>
                    <strong>{formatCurrency(totals.krw, "한국")}</strong>
                </article>
                <article className="dividend-chart-summary-card dividend-chart-summary-card--usd">
                    <span>달러 거래금액 합계</span>
                    <strong>{formatCurrency(totals.usd, "미국")}</strong>
                </article>
            </section>

            <section className="m3-card dividend-chart-card">
                <header className="dividend-chart-heading">
                    <div>
                        <h3>{chartTitle}</h3>
                        <p>원화와 달러는 각각 별도 축으로 표시합니다.</p>
                    </div>
                    {chartData.length > 0 && (
                        <span className="dividend-chart-period-count">{chartData.length}개 구간</span>
                    )}
                </header>

                <div className="dividend-chart-plot">
                    {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData} margin={{ top: 12, right: 12, left: 8, bottom: 4 }}>
                                <CartesianGrid stroke="#e9edf5" strokeDasharray="4 4" vertical={false} />
                                <XAxis
                                    dataKey={chartXAxisKey}
                                    tick={{ fontSize: 12, fill: "#667085" }}
                                    tickLine={false}
                                    axisLine={{ stroke: "#d9e0eb" }}
                                    interval="preserveStartEnd"
                                />
                                <YAxis
                                    yAxisId="left"
                                    tick={{ fontSize: 11, fill: "#667085" }}
                                    tickFormatter={(value) => formatAxisAmount(value, "krw")}
                                    tickLine={false}
                                    axisLine={false}
                                    width={72}
                                    label={{ value: "원화 (₩)", angle: -90, position: "insideLeft", fill: "#667085", fontSize: 11 }}
                                />
                                <YAxis
                                    yAxisId="right"
                                    orientation="right"
                                    tick={{ fontSize: 11, fill: "#667085" }}
                                    tickFormatter={(value) => formatAxisAmount(value, "usd")}
                                    tickLine={false}
                                    axisLine={false}
                                    width={64}
                                    label={{ value: "달러 ($)", angle: 90, position: "insideRight", fill: "#667085", fontSize: 11 }}
                                />
                                <Tooltip
                                    formatter={(value, name) => [
                                        formatCurrency(value, name === "usd" ? "미국" : "한국"),
                                        name === "usd" ? "달러" : "원화",
                                    ]}
                                    labelStyle={{ color: "#182230", fontWeight: 600 }}
                                    contentStyle={{ border: "1px solid #e5eaf2", borderRadius: 10, boxShadow: "0 8px 24px rgb(16 24 40 / 12%)" }}
                                />
                                <Legend
                                    formatter={(value) => (value === "krw" ? "원화 (₩)" : "달러 ($)")}
                                    verticalAlign="top"
                                    height={32}
                                    iconType="circle"
                                    iconSize={8}
                                />
                                <Line
                                    yAxisId="left"
                                    type="monotone"
                                    dataKey="krw"
                                    name="krw"
                                    stroke="#e45656"
                                    strokeWidth={2.5}
                                    dot={{ r: 3, fill: "#e45656", strokeWidth: 0 }}
                                    activeDot={{ r: 6, stroke: "#fff", strokeWidth: 2 }}
                                />
                                <Line
                                    yAxisId="right"
                                    type="monotone"
                                    dataKey="usd"
                                    name="usd"
                                    stroke="#3974e8"
                                    strokeWidth={2.5}
                                    dot={{ r: 3, fill: "#3974e8", strokeWidth: 0 }}
                                    activeDot={{ r: 6, stroke: "#fff", strokeWidth: 2 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="dividend-chart-empty" role="status">
                            <strong>표시할 거래금액 데이터가 없습니다.</strong>
                            <span>검색 조건을 바꾸거나 전체 내역을 조회해 주세요.</span>
                        </div>
                    )}
                </div>
            </section>

            <section className="m3-card dividend-chart-table">
                <header className="dividend-chart-heading">
                    <div>
                        <h3>월별 거래금액 내역</h3>
                        <p>통화별 월간 거래금액 합계와 연간 합계입니다.</p>
                    </div>
                    <span className="dividend-chart-period-count">{rows.length}개 항목</span>
                </header>
                <CommonTable headers={headers} rows={rows} />
            </section>
        </div>
    );
}
