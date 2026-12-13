/**
 * 대시보드 데이터를 조회하고 집계 결과를 화면에 제공한다.
 */

import { useEffect, useState } from "react";
import { dividendsService } from "../../api/dividend/dividendApi";
import { stockService } from "../../api/stock/stockApi";
import { nationService } from "../../api/nation/nationApi";
import { tradeService } from "../../api/trade/tradeApi";
import useBalance from "../../features/portfolio/balance/useBalance";
import { normalizeList } from "../../utils/comUtils";
import { buildDashboardData } from "./dashboardData";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#14b8a6"];

const EMPTY_DASHBOARD = {
  monthlyData: [],
  monthlyCumulativeData: [],
  stockData: [],
  nationData: [],
  rows: [],
  thisMonthByNation: [],
  totalDividendByNation: [],
  stockMap: {},
  nationMap: {},
  countryStockDividendData: [],
  monthlyCountryDividendData: [],
  monthlyDividendData: [],
  monthlyInvestmentData: [],
  totalDividend: 0,
  thisMonth: 0,
  dashboardSummary: {
    totalInvestment: { krw: 0, usd: 0 },
    annualDividendByNation: [],
    dividendCagrByNation: [],
    averageMonthlyDividendByNation: [],
    dividendChangeRate: null,
    dividendPaymentCount: 0,
    averageDividend: 0,
  },
};

export function useDashboard() {
  const [status, setStatus] = useState("loading");
  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD);
  const { balanceList, loading: balanceLoading, error: balanceError } = useBalance();

  useEffect(() => {
    let active = true;
    Promise.all([
      dividendsService.getDividends(1, 9999),
      stockService.getStockOptions(),
      nationService.getNations(),
      tradeService.getTrades(1, 9999),
    ]).then(([dividendRes, stockRes, nationRes, tradeRes]) => {
      if (!active) return;
      setDashboard(buildDashboardData({
        dividendRows: normalizeList(dividendRes?.data),
        tradeRows: normalizeList(tradeRes?.data),
        stocks: normalizeList(stockRes?.data),
        nations: normalizeList(nationRes?.data),
      }));
      setStatus("ready");
    }).catch((error) => {
      if (active) {
        console.error(error);
        setStatus("error");
      }
    });
    return () => { active = false; };
  }, []);

  const valuedHoldings = balanceList.filter((row) => row.market_value_krw != null);
  const marketValueKrw = valuedHoldings.reduce((sum, row) => sum + Number(row.market_value_krw), 0);

  return {
    ...dashboard,
    status,
    COLORS,
    valuedHoldings,
    holdingCount: balanceList.length,
    missingValuations: balanceList.length - valuedHoldings.length,
    marketValueKrw,
    balanceLoading,
    balanceError,
  };
}
