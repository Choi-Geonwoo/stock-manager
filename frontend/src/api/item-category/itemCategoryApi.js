import axiosInstance from "../axiosInstance";

const PATH = "/item-categories";

export const itemCategoryApi = {

    // 항목/상품 카테고리 목록 조회
    getItemCategories: (page = 1, size = 10, filters = {}) => {
        const params = new URLSearchParams();
        params.append("page", page);
        params.append("size", size);
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== "") params.append(key, value);
        });
        return axiosInstance.get(`${PATH}?${params.toString()}`);
    },

    // 단일 항목/상품 카테고리 조회
    getItemCategory: (itemCategoryNo) =>
        axiosInstance.get(`${PATH}/${itemCategoryNo}`),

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