import "../../styles/dashboard.css";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Banknote, CalendarDays, ChartColumn, Layers, RefreshCw, Wallet } from "lucide-react";
import { Button } from "../../components/ui/button";
import HoldingWeights from "./components/HoldingWeights";
import RecentDividendList from "./components/RecentDividendList";
import DividendTrend from "./components/DividendTrend";
import KpiCard from "./components/KpiCard";
import ThisMonthByNation from "./components/ThisMonthByNation";
import { formatCurrency } from "../../utils/comUtils";

export default function DashboardView({
  status, retry,
  countryStockDividendData = [],
  monthlyCountryDividendData = [],
  monthlyDividendData = [],
  rows = [],
  valuedHoldings = [],
  holdingCount = 0,
  missingValuations = 0,
  marketValueKrw = 0,
  balanceLoading,
  balanceError,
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
  const dividendChangeText = !totalDividendByNation.length
    ? "—"
    : dividendChangeRate == null
    ? "전월 데이터 없음"
    : `${dividendChangeRate > 0 ? "+" : ""}${dividendChangeRate.toFixed(1)}%`;
  const reportDate = new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "long",
  }).format(new Date());

  const [view, setView] = useState(0);
  const pending = status === "loading";
  const failed = status === "error";
  const unavailable = holdingCount > 0 && holdingCount === missingValuations;
  const reports = [
    ["월별", "올해 월별 배당금", monthlyDividendData],
    ["누적", "월별 누적 배당금", monthlyCountryDividendData],
    ["종목별", "종목별 배당금", countryStockDividendData],
  ];
  const [, title, data] = reports[view];

  return (
    <div className="dashboard-page">
      <header className="dashboard-heading">
        <h1>대시보드</h1>
        <span><CalendarDays size={15} aria-hidden />{reportDate}</span>
        <Button variant="outline" size="icon" disabled={pending || balanceLoading}
          aria-label="새로고침" title="새로고침" onClick={retry}><RefreshCw size={16} /></Button>
      </header>
      {(failed || balanceError) && (
        <div role="alert" className="report-error">
          {[failed && "투자·배당", balanceError && "잔고"].filter(Boolean).join(" 및 ")} 데이터를 불러오지 못했습니다.
          <Button size="sm" onClick={retry}>다시 시도</Button>
        </div>
      )}
      <dl className="portfolio">
        <KpiCard title="보유 주식 평가액" icon={Wallet}>
          <strong>{balanceLoading ? "조회 중" : balanceError || unavailable ? "—" : formatCurrency(marketValueKrw, "KRW")}</strong>
          {missingValuations > 0 && <small>시세·환율 미조회 {missingValuations}종목</small>}
        </KpiCard>
        <KpiCard title="보유 종목" icon={Layers}>
          <strong>{balanceLoading ? "조회 중" : balanceError ? "—" : holdingCount + "개"}</strong>
        </KpiCard>
        <KpiCard title="총 투자금액" icon={ChartColumn}>
          <ThisMonthByNation items={investmentByNation} emptyText={pending ? "조회 중" : "—"} />
        </KpiCard>
        <KpiCard title="총 배당금" icon={Banknote}>
          <ThisMonthByNation items={totalDividendByNation} emptyText={pending ? "조회 중" : "—"} />
        </KpiCard>
      </dl>
      {pending ? <div className="report-state" role="status">투자 내역을 불러오는 중입니다.</div> :
        !failed && <div className="analysis-grid">
          <section>
            <div className="trend-header">
              <h2>{title}</h2>
              <div role="group" aria-label="배당금 보기">
                {reports.map(([label], index) => (
                  <button key={label} aria-pressed={view === index} onClick={() => setView(index)}>{label}</button>
                ))}
              </div>
            </div>
            {data.length && (view !== 0 || data.some(row => row.krw || row.usd))
              ? <DividendTrend data={data} cumulative={view === 1} stocks={view === 2} />
              : <div className="report-state">
                  <ChartColumn size={30} aria-hidden />
                  {view === 0 ? "올해 받은 배당금이 없습니다." : "표시할 배당 내역이 없습니다."}
                  <Link to="/dividend">배당 내역 관리 <ArrowUpRight size={15} /></Link>
                </div>}
          </section>
          <section>
            <h2>배당 요약</h2>
            <dl className="insights">
              <KpiCard title="이번 달"><ThisMonthByNation items={thisMonthByNation} emptyText="—" /></KpiCard>
              <KpiCard title="전월 대비">{dividendChangeText}</KpiCard>
              <KpiCard title="올해 누적"><ThisMonthByNation items={annualDividendByNation} emptyText="—" /></KpiCard>
              <KpiCard title="월평균"><ThisMonthByNation items={averageMonthlyDividendByNation} emptyText="—" /></KpiCard>
              <KpiCard title="배당 성장률 (CAGR)">
                {dividendCagrByNation.length ? dividendCagrByNation.map(({ country, rate }) =>
                  <div key={country}>{country} {rate === null ? "데이터 부족" : rate.toFixed(1) + "%"}</div>
                ) : "—"}
              </KpiCard>
            </dl>
          </section>
        </div>}
      <div className="dashboard-details">
        <section>
          <header>
            <h2>보유 종목별 비중</h2>
            <Link to="/balance">잔고 보기 <ArrowUpRight size={15} aria-hidden /></Link>
          </header>
          {balanceLoading || balanceError
            ? <p>{balanceLoading ? "잔고 조회 중…" : "잔고를 불러오지 못했습니다."}</p>
            : <HoldingWeights holdings={valuedHoldings} total={marketValueKrw} missing={missingValuations} />}
        </section>
        <section>
          <header>
            <h2>최근 배당 입금</h2>
            <Link to="/dividend">배당 내역 <ArrowUpRight size={15} aria-hidden /></Link>
          </header>
          {pending || failed
            ? <p>{pending ? "배당 조회 중…" : "배당 내역을 불러오지 못했습니다."}</p>
            : <RecentDividendList rows={rows} />}
        </section>
      </div>
    </div>
  );
}
