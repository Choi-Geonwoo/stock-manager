/**
 * 국가 API 요청 함수를 제공한다.
 */

import axiosInstance from "../axiosInstance";
import { sharedGet } from "../sharedGet";

const PATH = "/nation";

export const nationService = {
    updateNation: (id, data) =>
        axiosInstance.put(`${PATH}/${encodeURIComponent(id)}`, data),


    /** 국가 목록을 조회한다. */
    getNations: () =>
        sharedGet(PATH),

    /** 검색 조건으로 국가 목록을 조회한다. @param {object} params 국가 검색 조건 */
    searchNations: (params = {}) =>
        sharedGet(PATH, params),

    /** 국가 정보를 등록한다. @param {object} data 등록할 국가 정보 */
    createNation: (data) =>
        axiosInstance.post(PATH, data),

    /** 식별자에 해당하는 국가 정보를 삭제한다. @param {string} id 국가 식별자 */
    deleteNation: (id) =>
        axiosInstance.delete(
            `${PATH}/${id}`
        ),

    /** 국가 정보를 전체 초기화한다. */
    resetNation: () =>
        axiosInstance.delete(
            `${PATH}/reset`
        ),

    /** 국가 정보를 엑셀 파일에서 일괄 등록한다. @param {File} file 업로드 파일 */
    uploadNationExcel: async (file) => {

        const formData = new FormData();

        formData.append("file", file);

        return await axiosInstance.post(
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
