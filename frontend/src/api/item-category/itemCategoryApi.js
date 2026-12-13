import axiosInstance from "../axiosInstance";
import { sharedGet, sharedPageGet } from "../sharedGet";

const PATH = "/item-categories";

export const itemCategoryApi = {

    // 항목/상품 카테고리 목록 조회
    getItemCategories: (page = 1, size = 10, filters = {}) =>
        sharedPageGet(PATH, page, size, filters),

    // 단일 항목/상품 카테고리 조회
    getItemCategory: (itemCategoryNo) =>
        sharedGet(`${PATH}/${itemCategoryNo}`),

    // 항목/상품 카테고리 등록
    createItemCategory: (data) =>
        axiosInstance.post(PATH, data),

    // 항목/상품 카테고리 수정
    updateItemCategory: (itemCategoryNo, data) =>
        axiosInstance.put(`${PATH}/${itemCategoryNo}`, data),

    // 항목/상품 카테고리 삭제
    deleteItemCategory: (itemCategoryNo) =>
        axiosInstance.delete(`${PATH}/${itemCategoryNo}`),
};

export default itemCategoryApi;
