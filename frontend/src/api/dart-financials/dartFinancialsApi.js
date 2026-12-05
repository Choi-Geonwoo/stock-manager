/**
 * OpenDART 배당·재무정보 조회 API를 제공한다.
 */

import axiosInstance from "../axiosInstance";

export const dartFinancialsService = {
  /** 국내 종목의 보고서별 배당·주요 재무정보를 조회한다. */
  getCompanyFinancials: (stockCode, year, reportCode) =>
    axiosInstance.get("/dart/financials", {
      params: {
        stock_code: stockCode,
        year,
        reprt_code: reportCode,
      },
    }),
};
