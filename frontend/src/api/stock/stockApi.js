import axiosInstance from "../axiosInstance";

const PATH = "/stock";

export const stockService = {

    // ==========================================
    // 조회
    // ==========================================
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

    // ==========================================
    // 등록
    // ==========================================
    createStock: (data) =>
        axiosInstance.post(
            PATH,
            data
        ),

    updateStock: (id, data) =>
        axiosInstance.put(
            `${PATH}/${id}`,
            data
        ),

    // ==========================================
    // 삭제
    // ==========================================
    deleteStock: (id) =>
        axiosInstance.delete(
            `${PATH}/${id}`
        ),

    // ==========================================
    // 초기화
    // ==========================================
    resetStock: () =>
        axiosInstance.delete(
            `${PATH}/reset`
        ),
};