import axiosInstance from "../axiosInstance";

const PATH = "/user-institution-inputs";

export const userInstitutionInputApi = {
    // 자산 입력 목록 조회
    getUserInstitutionInputs: (page = 1, size = 10, filters = {}) => {
        const params = new URLSearchParams();
        params.append("page", page);
        params.append("size", size);
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== "") params.append(key, value);
        });
        return axiosInstance.get(`${PATH}?${params.toString()}`);
    },

    // 특정 기관의 자산 입력 목록 조회 (카드 그리드용)
    getInputsByInstitution: (bninfrNo, userId = "", regYear = "") => {
        const params = new URLSearchParams();
        if (userId) params.append("user_id", userId);
        if (regYear) params.append("reg_year", regYear);
        return axiosInstance.get(`${PATH}/by-institution/${bninfrNo}?${params.toString()}`);
    },

    // 특정 카테고리의 자산 입력 목록 조회
    getInputsByCategory: (itemCatNo, userId = "", regYear = "") => {
        const params = new URLSearchParams();
        if (userId) params.append("user_id", userId);
        if (regYear) params.append("reg_year", regYear);
        return axiosInstance.get(`${PATH}/by-category/${itemCatNo}?${params.toString()}`);
    },

    // 단일 자산 입력 조회
    getUserInstitutionInput: (inputNo) =>
        axiosInstance.get(`${PATH}/${inputNo}`),

    // 자산 입력 등록
    createUserInstitutionInput: (data) =>
        axiosInstance.post(PATH, data),

    // 자산 입력 수정
    updateUserInstitutionInput: (inputNo, data) =>
        axiosInstance.put(`${PATH}/${inputNo}`, data),

    // 자산 입력 삭제
    deleteUserInstitutionInput: (inputNo) =>
        axiosInstance.delete(`${PATH}/${inputNo}`),
};

export default userInstitutionInputApi;
