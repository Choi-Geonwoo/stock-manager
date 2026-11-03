/**
 * 주식 API 요청 함수를 제공한다.
 */

import axiosInstance from "../axiosInstance";

const PATH = "/stock";

export const stockService = {

    /** 주식 데이터를 조회하거나 불러온다. */
    getStocks: (
        page = 1,
        size = 10,
        ntncd = "",
        stcktea = "",
        alctn = "",
        stcknm = "",
        useyn = ""
    ) =>
        axiosInstance.get(PATH, {
            params: {
                page,
                size,
                ntncd,
                stcktea,
                alctn,
                stcknm,
                useyn,
            },
        }),

    /** 입력값을 확인하고 주식 데이터를 등록한다. */
    createStock: (data) =>
        axiosInstance.post(
            PATH,
            data
        ),

    /** 선택한 주식 데이터를 수정한다. */
    updateStock: (id, data) =>
        axiosInstance.put(
            `${PATH}/${id}`,
            data
        ),

    /** 식별한 주식 데이터를 삭제한다. */
    deleteStock: (id) =>
        axiosInstance.delete(
            `${PATH}/${id}`
        ),

    /** 주식 입력 또는 검색 상태를 초기화한다. */
    resetStock: () =>
        axiosInstance.delete(
            `${PATH}/reset`
        ),
};