import { getCurrencyCodeByNation, getDividendMonthKey, getMonthKey } from "../../utils/comUtils";

/** 지원 통화에 해당하는 집계용 국가명을 반환한다. */
const normalizeNationName = (value) => {
  const currencyCode = getCurrencyCodeByNation(value);
  if (currencyCode === "USD") {
    return "미국";
  }
  if (currencyCode === "KRW") {
    return "한국";
  }
  return null;
};

/** 국가명을 차트 데이터의 시리즈 키로 변환한다. */
const getChartCountry = (countryName) => {
  const currencyCode = getCurrencyCodeByNation(countryName);
  if (currencyCode === "USD") {
    return "usa";
  }
  if (currencyCode === "KRW") {
    return "korea";
  }
  return null;
};

/** 직전 금액이 0이고 현재 금액이 양수이면 증감률을 미정으로 표시한다. */
const getChangeRate = (current, previous) => {
  if (previous === 0) return current > 0 ? null : 0;
  return ((current - previous) / previous) * 100;
};

/** 종목명 접두어로 국내 상장 상품의 차트 표시 국가를 판별한다. */
const isKoreanListedStockName = (stockName) =>
  /^(TIGER|KODEX|ACE|PLUS)\b/.test(String(stockName || ""));

/** 배당·거래 내역과 기준정보를 대시보드 차트와 요약 지표로 변환한다. */
export function buildDashboardData({ dividendRows, tradeRows, stocks, nations }, currentMonthKey = getMonthKey()) {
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

  const monthly = {};
  const stockTotals = {};
  const totalByNation = {};
  const annualByNation = {};
  const annualByYearNation = {};
  const monthlyByNation = {};
  const countryByMonth = {};
  const countryStockTotals = {};
  const currentYear = currentMonthKey.slice(0, 4);
  const currentMonthNumber = Number(currentMonthKey.slice(5, 7));
  const monthsThisYear = Array.from(
    { length: currentMonthNumber },
    (_, index) => `${currentYear}-${String(index + 1).padStart(2, "0")}`,
  );
  const previousMonthDate = new Date(`${currentMonthKey}-01T00:00:00Z`);
  previousMonthDate.setUTCMonth(previousMonthDate.getUTCMonth() - 1);
  const previousMonthKey = previousMonthDate.toISOString().slice(0, 7);

  let currentYearDividendCount = 0;
  let currentYearDividendTotal = 0;
  dividendRows.forEach((row) => {
    const ticker = row.stcktea || "";
    const stockInfo = stockMapByTicker[ticker];
    if (String(row.delyn || "N").toUpperCase() !== "N"
        || !stockInfo || String(stockInfo.useyn || "Y").toUpperCase() !== "Y") {
      return;
    }

    const amount = Number(row.dlngamt || 0);
    const month = getDividendMonthKey(row.dlngymd);
    if (month.startsWith(currentYear)) {
      currentYearDividendCount += 1;
      currentYearDividendTotal += amount;
    }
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

  const monthlyDividendData = monthsThisYear.map((month) => ({
    month,
    krw: countryByMonth[month]?.korea || 0,
    usd: countryByMonth[month]?.usa || 0,
  }));

  const monthlyInvestmentMap = {};
  const monthlyInvestmentByNation = {};
  tradeRows.forEach((row) => {
    const monthKey = getDividendMonthKey(row.dlngymd);
    const amount = Number(row.dlngamt || 0);

    if (!monthKey || row.byngyn !== "Y") {
      return;
    }

    const stockInfo = stockMapByTicker[row.stcktea] || {};
    const nationName =
      normalizeNationName(row.ntnnm)
      || normalizeNationName(nationMapByCode[stockInfo.ntncd] || stockInfo.ntnnm)
      || normalizeNationName(row.ntncd);
    if (!nationName) {
      return;
    }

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

  const nextMonthlyInvestmentData = monthsThisYear.map((month) => ({
    month,
    krw: Number(monthlyInvestmentMap[month]?.krw || 0),
    usd: Number(monthlyInvestmentMap[month]?.usd || 0),
  }));

  const totalInvestment = allMonthlyInvestmentData.reduce(
    (totals, item) => ({
      krw: totals.krw + item.krw,
      usd: totals.usd + item.usd,
    }),
    { krw: 0, usd: 0 }
  );

  const currentMonthDividend = monthly[currentMonthKey] || 0;
  const previousMonthDividend = monthly[previousMonthKey] || 0;
  const dividendChangeRate = getChangeRate(currentMonthDividend, previousMonthDividend);
  const changeByNation = (monthlyTotals) => Object.fromEntries(
    Object.entries(monthlyTotals).map(([country, months]) => [
      country,
      getChangeRate(months[currentMonthKey] || 0, months[previousMonthKey] || 0),
    ])
  );
  const dividendChangeByNation = changeByNation(monthlyByNation);
  const investmentChangeByNation = changeByNation(monthlyInvestmentByNation);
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

  const dashboardSummary = {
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
    dividendPaymentCount: currentYearDividendCount,
    averageDividend: currentYearDividendCount
      ? currentYearDividendTotal / currentYearDividendCount
      : 0,
  };

  const currentMonthTotals = countryByMonth[currentMonthKey] || {};
  const thisMonthByNation = Object.entries(currentMonthTotals)
    .filter(([, amount]) => amount > 0)
    .map(([country, amount]) => ({
      country: country === "korea" ? "한국" : "미국",
      amount,
    }));
  const totalDividendByNation = Object.entries(totalByNation)
    .filter(([, amount]) => amount > 0)
    .map(([country, amount]) => ({ country, amount, changeRate: dividendChangeByNation[country] }));
  return {
    rows: dividendRows,
    stockMap: stockMapByTicker,
    nationMap: nationMapByCode,
    monthlyData: nextMonthlyData,
    monthlyCumulativeData: nextMonthlyCumulativeData,
    countryStockDividendData: nextCountryStockDividendData,
    monthlyCountryDividendData: nextMonthlyCountryDividendData,
    monthlyDividendData,
    monthlyInvestmentData: nextMonthlyInvestmentData,
    totalDividendByNation,
    stockData: Object.entries(stockTotals).map(([name, value]) => ({ name, value })),
    nationData: Object.entries(totalByNation).map(([name, value]) => ({ name, value })),
    thisMonthByNation,
    dashboardSummary,
    totalDividend: totalDividendByNation.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    thisMonth: nextMonthlyData.at(-1)?.value ?? 0,
  };
}
