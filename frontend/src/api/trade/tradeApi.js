/**
 * 거래 API 요청 함수를 제공한다.
 */

import axiosInstance from "../axiosInstance";

const PATH = "/trade";

export const tradeService = {

    /** 거래 데이터를 조회하거나 불러온다. */
    getTrades: (page = 1, size = 10) =>
        axiosInstance.get(PATH, {
            params: {
                page,
                size
            }
        }),

    /** 거래 데이터를 조회하거나 불러온다. */
    getTrade: (id) =>
        axiosInstance.get(`${PATH}/${id}`),

    /** 입력값을 확인하고 거래 데이터를 등록한다. */
    createTrade: (data) =>
        axiosInstance.post(PATH, data),

    /** 선택한 거래 데이터를 수정한다. */
    updateTrade: (data) =>
        axiosInstance.put(PATH, data),

    /** 식별한 거래 데이터를 삭제한다. */
    deleteTrade: (id) =>
        axiosInstance.delete(`${PATH}/${id}`),

    /** 거래 입력 또는 검색 상태를 초기화한다. */
    resetTrade: () =>
        axiosInstance.delete(`${PATH}/reset`),

    /** 현재 조건으로 거래 데이터를 검색한다. */
    searchTrades: (searchParams) =>
        axiosInstance.get(
            `${PATH}/search`,
            {
                params: searchParams
            }
        ),

    /** 거래 파일 작업을 처리한다. */
    uploadTradesExcel: (file) => {

        const formData = new FormData();

        formData.append(
            "file",
            file
        );

        return axiosInstance.post(
            `${PATH}/excel/upload`,
            formData,
            {
                headers: {
                    "Content-Type":
                        "multipart/form-data"
                }
            }
        );
    }
};