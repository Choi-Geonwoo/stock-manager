/**
 * 잔고 API 요청 함수를 제공한다.
 */

import axiosInstance from "../../../api/axiosInstance";

const PATH = "/balance";

export const balanceApi = {

    // 보유 종목 조회
    /** 잔고 데이터를 조회하거나 불러온다. */
    getBalanceList: (signal) =>
        axiosInstance.get(PATH, { signal }),

};