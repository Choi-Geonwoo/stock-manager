import axiosInstance from "../../../api/axiosInstance";
import { sharedGet, sharedPageGet } from "../../../api/sharedGet";

const PATH = "/user-institution-inputs";

export const userInstitutionInputApi = {
    getImportedSummary: () => sharedGet(`${PATH}/summary`),
    // 전체 날짜별 자산 스냅샷 조회
    getAllUserInstitutionInputs: () =>
        sharedGet(`${PATH}/snapshots`),

    // 자산 입력 목록 조회
    getUserInstitutionInputs: (page = 1, size = 10, filters = {}) =>
        sharedPageGet(PATH, page, size, filters),

    // 특정 기관의 자산 입력 목록 조회 (카드 그리드용)
    getInputsByInstitution: (bninfrNo) => {
        return sharedGet(`${PATH}/by-institution/${bninfrNo}`);
    },

    // 특정 카테고리의 자산 입력 목록 조회
    getInputsByCategory: (itemCatNo) => {
        return sharedGet(`${PATH}/by-category/${itemCatNo}`);
    },

    // 카드 그리드에서 입력한 데이터를 트랜잭션 단위로 저장
    saveUserInstitutionInputs: (data) =>
        axiosInstance.post(`${PATH}/batch`, data),

    // 단일 자산 입력 조회
    getUserInstitutionInput: (inputNo) =>
        sharedGet(`${PATH}/${inputNo}`),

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
