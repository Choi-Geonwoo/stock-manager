/**
 * 배당 달력 API 요청 함수를 제공한다.
 */

import axiosInstance from "../axiosInstance";

const PATH = "/calendar";

export const calendarService = {
  /** 배당 달력 데이터를 조회하거나 불러온다. */
  getCalendar: (yyyymm) =>
    axiosInstance.get(`${PATH}/${yyyymm}`),
};