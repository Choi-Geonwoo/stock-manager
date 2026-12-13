/**
 * 은행·증권 API 요청 함수를 제공한다.
 */

import axiosInstance from "../axiosInstance";
import { sharedGet } from "../sharedGet";

const PATH = "/bank";

export const bankService = {
  updateBank: (id, data) =>
      axiosInstance.put(`${PATH}/${encodeURIComponent(id)}`, data),

  /** 은행·증권 데이터를 조회하거나 불러온다. */
  getBanks: () => 
    sharedGet(PATH),

  /** 입력값을 확인하고 은행·증권 데이터를 등록한다. */
  createBank: (data) => 
    axiosInstance.post(PATH, data),

  /** 식별한 은행·증권 데이터를 삭제한다. */
  deleteBank: (id) => 
    axiosInstance.delete(`${PATH}/${id}`),

  /** 은행·증권 입력 또는 검색 상태를 초기화한다. */
  resetBank: () => 
    axiosInstance.delete(`${PATH}/reset`),

  /** 현재 조건으로 은행·증권 데이터를 검색한다. */
  searchBanks: (field, keyword) =>
    axiosInstance.get(`${PATH}/search`, {
      params: { field, keyword },
    }),

  /** 현재 조건으로 은행·증권 데이터를 검색한다. */
  searchBanksByCodeAndName: (bncd, bnnm, useyn = "") =>
    axiosInstance.get(`${PATH}/search`, {
      params: { bncd, bnnm, useyn },
    }),


    /** 은행·증권 파일 작업을 처리한다. */
    uploadBanksExcel: async (file) => {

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
