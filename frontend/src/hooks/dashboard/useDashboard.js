/**
 * 대시보드 화면의 상태와 사용자 동작을 관리한다.
 */

import { useEffect, useMemo, useState } from "react";
import { dividendsService } from "../../api/dividend/dividendApi";
import { stockService } from "../../api/stock/stockApi";
import { nationService } from "../../api/nation/nationApi";
import { tradeService } from "../../api/trade/tradeApi";
import { balanceApi } from "../../api/balance/balanceApi";
import {
  getDividendMonthKey,
  getMonthKey,
  normalizeList,
} from "../../utils/comUtils";

/** 대시보드 값을 화면 표시 형식으로 변환한다. */
const normalizeNationName = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return null;

  const normalized = raw.replace(/\s+/g, "").toLowerCase();

  if (normalized.includes("미국") || normalized.includes("usa") || normalized.includes("us")) {
    return "미국";
  }

  if (normalized.includes("한국") || normalized.includes("korea") || normalized.includes("kr")) {
    return "한국";
  }

  return null;
};

/** 대시보드 데이터를 조회하거나 불러온다. */
const getChartCountry = (countryName) => {
  const normalized = String(countryName || "").replace(/\s+/g, "").toLowerCase();

  if (normalized.includes("미국") || normalized.includes("usa") || normalized.includes("us")) {
    return "usa";
  }

  if (normalized.includes("한국") || normalized.includes("korea") || normalized.includes("kr")) {
    return "korea";
  }

  return null;
};

/** 대시보드 데이터를 조회하거나 불러온다. */
const getChangeRate = (current, previous) => {
  if (previous === 0) return current > 0 ? null : 0;
  return ((current - previous) / previous) * 100;
};

/** 대시보드 기능의 is korean listed stock name 동작을 처리한다. */
const isKoreanListedStockName = (stockName) =>
  /^(TIGER|KODEX|ACE|PLUS)\b/.test(String(stockName || ""));

/** 대시보드 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export function useDashboard() {
  const [monthlyData, setMonthlyData] = useState([]);
  const [monthlyCumulativeData, setMonthlyCumulativeData] = useState([]);
  const [stockData, setStockData] = useState([]);
  const [nationData, setNationData] = useState([]);
  const [rows, setRows] = useState([]);
  const [thisMonthByNation, setThisMonthByNation] = useState([]);
  const [totalDividendByNation, setTotalDividendByNation] = useState([]);
  const [stockMap, setStockMap] = useState({});
  const [nationMap, setNationMap] = useState({});
  const [countryStockDividendData, setCountryStockDividendData] = useState([]);
  const [monthlyCountryDividendData, setMonthlyCountryDividendData] = useState([]);
  const [monthlyDividendData, setMonthlyDividendData] = useState([]);
  const [monthlyInvestmentData, setMonthlyInvestmentData] = useState([]);
  const [holdingCount, setHoldingCount] = useState(0);
  const [dashboardSummary, setDashboardSummary] = useState({
    totalInvestment: { krw: 0, usd: 0 },
    annualDividendByNation: [],
    dividendCagrByNation: [],
    averageMonthlyDividendByNation: [],
    dividendChangeRate: null,
    dividendPaymentCount: 0,
    averageDividend: 0,
  });

  useEffect(() => {
    load();
  }, []);

  /** 대시보드 데이터를 조회하거나 불러온다. */
  const load = async () => {
    try {
      const [dividendRes, stockRes, nationRes, tradeRes, balanceRes] = await Promise.all([
        dividendsService.getDividends(1, 9999),
        stockService.getStocks(1, 9999),
        nationService.getNations(),
        tradeService.getTrades(1, 9999),
        balanceApi.getBalanceList(),
      ]);

      const dividendRows = normalizeList(dividendRes?.data);
      const tradeRows = normalizeList(tradeRes?.data);
      const stocks = normalizeList(stockRes?.data);
      const nations = normalizeList(nationRes?.data);
      const balances = normalizeList(balanceRes?.data);

      setRows(dividendRows);
      setHoldingCount(balances.length);

      const stockMapByTicker = {};
      const nationMapByCode = {};
      stocks.forEach((stock) => {
        if (stock?.stcktea) {
          stockMapByTicker[stock.stcktea] = {
            ntncd: stock.ntncd,
            ntnnm: stock.ntnnm || "",
            useyn: stock.useyn || "Y",
          };
        }
      });

      nations.forEach((nation) => {
        if (nation?.ntncd) {
          nationMapByCode[nation.ntncd] = nation.ntnnm || "";
        }
      });

      setStockMap(stockMapByTicker);
      setNationMap(nationMapByCode);

      const monthly = {};
      const stockTotals = {};
      const totalByNation = {};
      const annualByNation = {};
      const annualByYearNation = {};
      const monthlyByNation = {};
      const countryByMonth = {};
      const countryStockTotals = {};
      const currentYear = getMonthKey().slice(0, 4);
      const currentMonthKey = getMonthKey();
      const previousMonthDate = new Date(`${currentMonthKey}-01T00:00:00Z`);
      previousMonthDate.setUTCMonth(previousMonthDate.getUTCMonth() - 1);
      const previousMonthKey = previousMonthDate.toISOString().slice(0, 7);

      const activeDividendRows = dividendRows.filter((row) => {
        const stockInfo = stockMapByTicker[row.stcktea];
        return (
          String(row.delyn || "N").toUpperCase() === "N"
          && stockInfo
          && String(stockInfo.useyn || "Y").toUpperCase() === "Y"
        );
      });

      activeDividendRows.forEach((row) => {
        const amount = Number(row.dlngamt || 0);
        const ticker = row.stcktea || "";
        const month = getDividendMonthKey(row.dlngymd);
        const stockInfo = stockMapByTicker[ticker] || {};
        const resolvedNationName = normalizeNationName(
          nationMapByCode[stockInfo.ntncd] || stockInfo.ntnnm || row.ntnnm || ""
        );

        if (!resolvedNationName) {
          return;
        }

        totalByNation[resolvedNationName] = (totalByNation[resolvedNationName] || 0) + amount;

        const year = String(row.dlngymd || "").replace(/[^0-9]/g, "").slice(0, 4);
        if (year) {
          annualByYearNation[resolvedNationName] ||= {};
          annualByYearNation[resolvedNationName][year] =
            (annualByYearNation[resolvedNationName][year] || 0) + Number(row.dvdnd || 0);
        }

        if (month) {
          monthly[month] = (monthly[month] || 0) + amount;

          if (month.startsWith(currentYear)) {
            annualByNation[resolvedNationName] =
              (annualByNation[resolvedNationName] || 0) + amount;
          }

          if (!monthlyByNation[resolvedNationName]) {
            monthlyByNation[resolvedNationName] = {};
          }

          monthlyByNation[resolvedNationName][month] =
            (monthlyByNation[resolvedNationName][month] || 0) + amount;

          const chartCountry = getChartCountry(resolvedNationName);
          if (chartCountry) {
            if (!countryByMonth[month]) {
              countryByMonth[month] = {};
            }

            countryByMonth[month][chartCountry] =
              (countryByMonth[month][chartCountry] || 0) + amount;
          }
        }

        if (ticker) {
          stockTotals[ticker] = (stockTotals[ticker] || 0) + amount;
        }

        const stockName = String(row.stcknm || ticker || "기타");
        const stockKey = `${resolvedNationName}::${stockName}`;
        countryStockTotals[stockKey] = (countryStockTotals[stockKey] || 0) + amount;
      });

      const nextMonthlyData = Object.keys(monthly)
        .sort()
        .map((monthKey) => ({ month: monthKey, value: monthly[monthKey] }));

      let cumulativeValue = 0;
      const nextMonthlyCumulativeData = nextMonthlyData.map((item) => {
        cumulativeValue += item.value;
        return { month: item.month, value: cumulativeValue };
      });

      const nextCountryStockDividendData = Object.entries(countryStockTotals)
        .filter(([, value]) => value > 0)
        .map(([key, value]) => {
          const [country, stockName] = key.split("::");
          const displayCountry = isKoreanListedStockName(stockName) ? "한국" : country;
          return {
            name: stockName,
            country: displayCountry,
            korea: displayCountry === "한국" ? value : null,
            usa: displayCountry === "미국" ? value : null,
          };
        })
        .sort((a, b) => (a.country === "한국" ? 0 : 1) - (b.country === "한국" ? 0 : 1)
          || a.name.localeCompare(b.name, "ko"));

      const runningTotals = {};
      const nextMonthlyCountryDividendData = Object.keys(countryByMonth)
        .sort()
        .map((monthKey) => {
          const monthEntry = { month: monthKey };
          const countries = Object.keys(countryByMonth[monthKey] || {});

          countries.forEach((country) => {
            runningTotals[country] =
              (runningTotals[country] || 0) + (countryByMonth[monthKey][country] || 0);
          });

          monthEntry.korea = runningTotals.korea || 0;
          monthEntry.usa = runningTotals.usa || 0;

          return monthEntry;
        })
        .filter((entry) => entry.korea > 0 || entry.usa > 0);

      const monthlyDividendData = Array.from(
        { length: Number(getMonthKey().slice(5, 7)) },
        (_, index) => {
          const monthKey = `${currentYear}-${String(index + 1).padStart(2, "0")}`;
          const monthEntry = countryByMonth[monthKey] || {};
          return {
            month: monthKey,
            krw: monthEntry.korea || 0,
            usd: monthEntry.usa || 0,
          };
        }
      );

      const monthlyInvestmentMap = {};
      const monthlyInvestmentByNation = {};
      tradeRows.forEach((row) => {
        const monthKey = getDividendMonthKey(row.dlngymd);
        const amount = Number(row.dlngamt || 0);

        if (!monthKey || row.byngyn !== "Y") {
          return;
        }

        const nationName = normalizeNationName(row.ntnnm || "");
        const bucket = nationName === "미국" ? "usd" : "krw";

        if (!monthlyInvestmentMap[monthKey]) {
          monthlyInvestmentMap[monthKey] = { month: monthKey, krw: 0, usd: 0 };
        }

        monthlyInvestmentMap[monthKey][bucket] += amount;
        if (!monthlyInvestmentByNation[nationName]) {
          monthlyInvestmentByNation[nationName] = {};
        }
        monthlyInvestmentByNation[nationName][monthKey] =
          (monthlyInvestmentByNation[nationName][monthKey] || 0) + amount;
      });

      const allMonthlyInvestmentData = Object.keys(monthlyInvestmentMap)
        .sort()
        .map((monthKey) => ({
          month: monthKey,
          krw: Number(monthlyInvestmentMap[monthKey].krw || 0),
          usd: Number(monthlyInvestmentMap[monthKey].usd || 0),
        }))
        .filter((entry) => entry.krw > 0 || entry.usd > 0);

      const currentMonthNumber = Number(getMonthKey().slice(5, 7));
      const nextMonthlyInvestmentData = Array.from(
        { length: currentMonthNumber },
        (_, index) => {
          const monthKey = `${currentYear}-${String(index + 1).padStart(2, "0")}`;
          const entry = monthlyInvestmentMap[monthKey] || {};
          return {
            month: monthKey,
            krw: Number(entry.krw || 0),
            usd: Number(entry.usd || 0),
          };
        }
      );

      const totalInvestment = allMonthlyInvestmentData.reduce(
        (totals, item) => ({
          krw: totals.krw + item.krw,
          usd: totals.usd + item.usd,
        }),
        { krw: 0, usd: 0 }
      );

      const currentMonthDividend = monthly[currentMonthKey] || 0;
      const previousMonthDividend = monthly[previousMonthKey] || 0;
      const currentYearDividendRows = activeDividendRows.filter((row) =>
        getDividendMonthKey(row.dlngymd).startsWith(currentYear)
      );
      const currentYearDividendTotal = currentYearDividendRows.reduce(
        (sum, row) => sum + Number(row.dlngamt || 0),
        0
      );
      const dividendChangeRate = previousMonthDividend === 0
        ? (currentMonthDividend > 0 ? null : 0)
        : ((currentMonthDividend - previousMonthDividend) / previousMonthDividend) * 100;
      const dividendChangeByNation = Object.fromEntries(
        Object.entries(monthlyByNation).map(([country, months]) => [
          country,
          getChangeRate(months[currentMonthKey] || 0, months[previousMonthKey] || 0),
        ])
      );
      const investmentChangeByNation = Object.fromEntries(
        Object.entries(monthlyInvestmentByNation).map(([country, months]) => [
          country,
          getChangeRate(months[currentMonthKey] || 0, months[previousMonthKey] || 0),
        ])
      );
      const dividendCagrByNation = Object.entries(annualByYearNation)
        .map(([country, yearlyTotals]) => {
          const years = Object.keys(yearlyTotals)
            .filter((year) => yearlyTotals[year] > 0)
            .sort();
          const firstYear = years[0];
          const lastYear = years[years.length - 1];
          const yearSpan = Number(lastYear) - Number(firstYear);

          if (!firstYear || !lastYear || yearSpan <= 0) {
            return { country, rate: null };
          }

          return {
            country,
            rate: (Math.pow(yearlyTotals[lastYear] / yearlyTotals[firstYear], 1 / yearSpan) - 1) * 100,
          };
        })
        .filter(({ rate }) => rate === null || Number.isFinite(rate));

      setDashboardSummary({
        totalInvestment,
        investmentChangeByNation,
        annualDividendByNation: Object.entries(annualByNation)
          .filter(([, amount]) => amount > 0)
          .map(([country, amount]) => ({ country, amount })),
        dividendCagrByNation,
        averageMonthlyDividendByNation: Object.entries(annualByNation)
          .map(([country, amount]) => ({
            country,
            amount: currentMonthNumber ? amount / currentMonthNumber : 0,
          }))
          .filter(({ amount }) => amount > 0),
        dividendChangeRate,
        dividendPaymentCount: currentYearDividendRows.length,
        averageDividend: currentYearDividendRows.length
          ? currentYearDividendTotal / currentYearDividendRows.length
          : 0,
      });

      setMonthlyData(nextMonthlyData);
      setMonthlyCumulativeData(nextMonthlyCumulativeData);
      setCountryStockDividendData(nextCountryStockDividendData);
      setMonthlyCountryDividendData(nextMonthlyCountryDividendData);
      setMonthlyDividendData(monthlyDividendData);
      setMonthlyInvestmentData(nextMonthlyInvestmentData);
      setTotalDividendByNation(
        Object.entries(totalByNation)
          .filter(([, value]) => value > 0)
          .map(([country, value]) => ({
            country,
            amount: value,
            changeRate: dividendChangeByNation[country],
          }))
      );

      setStockData(
        Object.keys(stockTotals).map((ticker) => ({
          name: ticker,
          value: stockTotals[ticker],
        }))
      );

      setNationData(
        Object.keys(totalByNation).map((country) => ({
          name: country,
          value: totalByNation[country],
        }))
      );

      const monthTotalByNation = {};

      activeDividendRows.forEach((row) => {
        const dividendMonthKey = getDividendMonthKey(row.dlngymd);
        if (!dividendMonthKey || dividendMonthKey !== currentMonthKey) {
          return;
        }

        const ticker = row.stcktea || "";
        const stockInfo = stockMapByTicker[ticker] || {};
        const nationName = normalizeNationName(
          nationMapByCode[stockInfo.ntncd] || stockInfo.ntnnm || row.ntnnm || ""
        );

        if (!nationName) {
          return;
        }

        monthTotalByNation[nationName] =
          (monthTotalByNation[nationName] || 0) + Number(row.dlngamt || 0);
      });

      setThisMonthByNation(
        Object.entries(monthTotalByNation)
          .filter(([, amount]) => amount > 0)
          .map(([country, amount]) => ({
            country,
            amount,
          }))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const totalDividend = useMemo(
    () => totalDividendByNation.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [totalDividendByNation]
  );

  const thisMonth = monthlyData.length > 0 ? monthlyData[monthlyData.length - 1].value : 0;

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#14b8a6"];

  return {
    monthlyData,
    monthlyCumulativeData,
    stockData,
    nationData,
    rows,
    totalDividend,
    totalDividendByNation,
    thisMonth,
    thisMonthByNation,
    stockMap,
    nationMap,
    COLORS,
    countryStockDividendData,
    monthlyCountryDividendData,
    monthlyInvestmentData,
    monthlyDividendData,
    holdingCount,
    dashboardSummary,
  };
}