/**
 * OpenDART 배당·재무정보 화면의 조회 상태를 관리한다.
 */

import { useEffect, useState } from "react";
import { dartFinancialsService } from "../../api/dart-financials/dartFinancialsApi";
import { stockService } from "../../api/stock/stockApi";

const currentYear = new Date().getFullYear();

/** OpenDART 재무정보 화면에 필요한 데이터와 조회 동작을 제공한다. */
export function useDartFinancials() {
  const [stocks, setStocks] = useState([]);
  const [selectedStock, setSelectedStock] = useState("");
  const [year, setYear] = useState(String(currentYear - 1));
  const [reportCode, setReportCode] = useState("11011");
  const [result, setResult] = useState(null);
  const [loadingStocks, setLoadingStocks] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadStocks = async () => {
      try {
        const response = await stockService.getStocks(1, 9999, "", "", "", "", "Y");
        const domesticStocks = (response.data?.data || []).filter((stock) =>
          /^\d{6}(?:\.(?:KS|KQ))?$/i.test(String(stock.stcktea || "").trim()),
        );
        if (active) {
          setStocks(domesticStocks);
          setSelectedStock(domesticStocks[0]?.stcktea || "");
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message || "종목 목록을 불러오지 못했습니다.");
        }
      } finally {
        if (active) setLoadingStocks(false);
      }
    };

    loadStocks();
    return () => {
      active = false;
    };
  }, []);

  const search = async () => {
    if (!selectedStock) {
      setError("OpenDART에서 조회할 국내 종목을 선택하세요.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await dartFinancialsService.getCompanyFinancials(
        selectedStock,
        year,
        reportCode,
      );
      setResult(response.data);
    } catch (requestError) {
      setError(requestError.message || "OpenDART 정보를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const yearOptions = Array.from(
    { length: currentYear - 2014 },
    (_, index) => {
      const optionYear = String(currentYear - index);
      return { value: optionYear, label: `${optionYear}년` };
    },
  );

  const reportOptions = [
    { value: "11011", label: "사업보고서" },
    { value: "11012", label: "반기보고서" },
    { value: "11013", label: "1분기보고서" },
    { value: "11014", label: "3분기보고서" },
  ];

  return {
    stocks,
    selectedStock,
    setSelectedStock,
    year,
    setYear,
    reportCode,
    setReportCode,
    result,
    loadingStocks,
    loading,
    error,
    search,
    yearOptions,
    reportOptions,
  };
}
