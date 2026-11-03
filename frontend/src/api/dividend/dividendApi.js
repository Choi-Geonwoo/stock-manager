/**
 * 배당 API 요청 함수를 제공한다.
 */

import axiosInstance from "../axiosInstance";

const PATH = "/dividend";

export const dividendsService = {

    /** 배당 데이터를 조회하거나 불러온다. */
    getDividends: (
        page = 1,
        size = 10,
        year = "",
        month = "",
        bank = "",
        stock = ""
    ) =>
        axiosInstance.get("/dividend", {
            params: {
                page,
                size,
                year,
                month,
                bank,
                stock,
            },
        }),


    /** 배당 데이터를 조회하거나 불러온다. */
    getMonthlyChart: (
        year = "",
        month = "",
        bank = "",
        stock = ""
    ) =>
        axiosInstance.get(`${PATH}/monthly`, {
            params: {
                year,
                month,
                bank,
                stock,
            },
        }),

    /** 입력값을 확인하고 배당 데이터를 등록한다. */
    createDividend: (data) =>
        axiosInstance.post(PATH, data),

    /** 선택한 배당 데이터를 수정한다. */
    updateDividend: (data) =>
        axiosInstance.put(`${PATH}/update`, data),

    /** 식별한 배당 데이터를 삭제한다. */
    deleteDividend: (id) =>
        axiosInstance.delete(`${PATH}/${id}`),

    /** 배당 입력 또는 검색 상태를 초기화한다. */
    resetDividend: () =>
        axiosInstance.delete(`${PATH}/reset`),
    /** 배당 파일 작업을 처리한다. */
    uploadDividendFile: (file, dlngymd, alctndlngdsctn_no, filenm = "") => { 
        const formData = new FormData();
        
        if (file) {
            formData.append("file", file);
        }
        
        formData.append("dlngymd", String(dlngymd).replaceAll("-", ""));
        formData.append("alctndlngdsctn_no", String(alctndlngdsctn_no).trim());
        if (filenm) {
            formData.append("filenm", filenm);
        }
        return axiosInstance.post(
            `${PATH}/upload`,
            formData,
            {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            }
        );
    }
};