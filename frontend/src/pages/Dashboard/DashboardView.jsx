/**
 * Dashboard 화면의 사용자 인터페이스를 렌더링한다.
 */

import "../../styles/dashboard.css";

import {
  Banknote,
  CalendarDays,
  CalendarRange,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import KpiCard from "./components/KpiCard";
import SectionCard from "./components/SectionCard";
import ThisMonthByNation from "./components/ThisMonthByNation";
import { formatCurrency } from "../../utils/comUtils";

/**
 * 자산·배당 집계 데이터를 KPI와 차트로 시각화한다.
 * @param {object} props 요약 지표와 국가·월별 차트 데이터
 */
export default function DashboardView({
  countryStockDividendData = [],
  monthlyCountryDividendData = [],
  monthlyDividendData = [],
  holdingCount = 0,
  totalDividendByNation = [],
  thisMonthByNation = [],
  dashboardSummary = {},
}) {
  const totalInvestment = dashboardSummary.totalInvestment || { krw: 0, usd: 0 };
  const annualDividendByNation = dashboardSummary.annualDividendByNation || [];
  const dividendCagrByNation = dashboardSummary.dividendCagrByNation || [];
  const investmentByNation = [
    { country: "한국", amount: totalInvestment.krw, changeRate: dashboardSummary.investmentChangeByNation?.한국 },
    { country: "미국", amount: totalInvestment.usd, changeRate: dashboardSummary.investmentChangeByNation?.미국 },
  ].filter((item) => item.amount > 0);
  const averageMonthlyDividendByNation = dashboardSummary.averageMonthlyDividendByNation || [];
  const dividendChangeRate = dashboardSummary.dividendChangeRate;
  const dividendChangeText = dividendChangeRate === null
    ? "전월 데이터 없음"
    : `${dividendChangeRate >= 0 ? "+" : ""}${dividendChangeRate.toFixed(1)}%`;
  const reportDate = new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "long",
  }).format(new Date());

  return (
    <div className="dashboard-page">
      <header className="dashboard-heading">
        <div>
          <span className="dashboard-eyebrow">PORTFOLIO OVERVIEW</span>
          <h1>대시보드</h1>
          <p>투자 자산과 배당 흐름을 한눈에 살펴보세요.</p>
        </div>
        <span className="dashboard-date">
          <CalendarDays size={16} aria-hidden="true" />
          {reportDate}
        </span>
      </header>

      <div className="kpi-grid">
        <KpiCard title="총 배당금" icon={Banknote} tone="violet">
          <ThisMonthByNation items={totalDividendByNation} emptyText="총 배당 데이터 없음" />
        </KpiCard>

        <KpiCard title="보유 종목 수" icon={TrendingUp} tone="blue">
          <p>{holdingCount}개</p>
        </KpiCard>

        <KpiCard title="총 투자금액" icon={Wallet} tone="cyan">
          <ThisMonthByNation items={investmentByNation} emptyText="총 투자 데이터 없음" />
        </KpiCard>

        <KpiCard title="올해 배당금" icon={CalendarDays} tone="green">
          <ThisMonthByNation items={annualDividendByNation} emptyText="올해 배당 데이터 없음" />
        </KpiCard>

        <KpiCard title="월평균 배당금" icon={CalendarRange} tone="amber">
          <ThisMonthByNation items={averageMonthlyDividendByNation} emptyText="월평균 배당 데이터 없음" />
        </KpiCard>

        <KpiCard title="전월 대비 배당금 증감률" icon={TrendingUp} tone="green">
          <p>{dividendChangeText}</p>
        </KpiCard>

        <KpiCard title="배당성장률 (CAGR)" icon={TrendingUp} tone="blue">
          {dividendCagrByNation.length === 0 ? (
            <p>데이터 없음</p>
          ) : (
            <div className="kpi-amount-list">
              {dividendCagrByNation.map(({ country, rate }) => (
                <strong key={country}>
                  {country}: {rate === null ? "데이터 부족" : `${rate >= 0 ? "+" : ""}${rate.toFixed(1)}%`}
                </strong>
              ))}
            </div>
          )}
        </KpiCard>

        <KpiCard title="이번달 국가별 누적 배당금" icon={Banknote} tone="violet">
          <ThisMonthByNation items={thisMonthByNation} emptyText="이번달 배당 데이터 없음" />
        </KpiCard>
      </div>

      <div className="dashboard-chart-grid">
        <SectionCard
          title="종목별 배당금"
          description="국가별 보유 종목의 배당 현황"
        >
          {countryStockDividendData.length === 0 ? (
            <div className="dashboard-empty-state">데이터 없음</div>
          ) : (
            <div className="dashboard-chart dashboard-chart-short">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <BarChart data={countryStockDividendData} margin={{ top: 20, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid stroke="#e9edf5" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#8290a6" }} axisLine={false} tickLine={false} angle={-20} textAnchor="end" height={72} />
                  <YAxis yAxisId="korea" orientation="left" tick={{ fontSize: 11, fill: "#8290a6" }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="usa" orientation="right" tick={{ fontSize: 11, fill: "#8290a6" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, borderColor: "#e5eaf2", boxShadow: "0 8px 24px rgb(22 34 58 / 12%)" }}
                    formatter={(value, name) => [
                      formatCurrency(value, name === "미국" ? "미국" : "한국"),
                      name,
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: "#68758c" }} />
                  <Bar yAxisId="korea" dataKey="korea" name="한국" fill="#1ba987" radius={[5, 5, 0, 0]} />
                  <Bar yAxisId="usa" dataKey="usa" name="미국" fill="#5872df" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="월별 누적 배당금 (국가별)"
          description="등록된 배당 내역을 월별로 누적 집계"
        >
          {monthlyCountryDividendData.length === 0 ? (
            <div className="dashboard-empty-state">월별 누적 배당 데이터 없음</div>
          ) : (
            <div className="dashboard-chart">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <LineChart data={monthlyCountryDividendData} margin={{ top: 20, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid stroke="#e9edf5" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#8290a6" }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="korea" orientation="left" tick={{ fontSize: 11, fill: "#8290a6" }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="usa" orientation="right" tick={{ fontSize: 11, fill: "#8290a6" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, borderColor: "#e5eaf2", boxShadow: "0 8px 24px rgb(22 34 58 / 12%)" }}
                    formatter={(value, name) => [
                      formatCurrency(value, name === "미국" ? "미국" : "한국"),
                      name,
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: "#68758c" }} />
                  <Bar yAxisId="korea" dataKey="korea" name="한국" fill="#1ba987" radius={[5, 5, 0, 0]} />
                  <Line yAxisId="usa" dataKey="usa" name="미국" stroke="#5872df" strokeWidth={2.5} dot={{ r: 3, fill: "#5872df" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="월별 배당 금액"
        description="최근 월별 배당을 통화별로 비교"
      >
        {monthlyDividendData.length === 0 ? (
          <div className="dashboard-empty-state">월별 투자금액 데이터 없음</div>
        ) : (
          <div className="dashboard-chart dashboard-chart-short">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <BarChart data={monthlyDividendData} margin={{ top: 20, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid stroke="#e9edf5" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#8290a6" }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#8290a6" }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "#8290a6" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, borderColor: "#e5eaf2", boxShadow: "0 8px 24px rgb(22 34 58 / 12%)" }}
                  formatter={(value, name) => {
                    if (name === "krw") return [formatCurrency(value, "한국"), "원화"];
                    if (name === "usd") return [formatCurrency(value, "미국"), "달러"];
                    return [formatCurrency(value), name];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12, color: "#68758c" }} />
                <Bar yAxisId="left" dataKey="krw" name="원화" fill="#1ba987" radius={[5, 5, 0, 0]} />
                <Bar yAxisId="right" dataKey="usd" name="달러" fill="#5872df" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </SectionCard>
    </div>
  );
}