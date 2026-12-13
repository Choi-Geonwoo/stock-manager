import axiosInstance from "./axiosInstance";

const pending = new Map();

// 저장 직후의 조회가 저장 전에 시작된 응답을 공유하지 않도록 한다.
axiosInstance.interceptors.response.use((response) => {
    const method = response.config.method;
    if (method === "post" || method === "put" || method === "patch" || method === "delete") {
        pending.clear();
    }
    return response;
});

/** 주소와 조회 조건이 같은 진행 중 요청의 응답을 공유한다. */
export function sharedGet(path, params = {}) {
    const key = axiosInstance.getUri({ url: path, params });
    const existing = pending.get(key);
    if (existing) return existing;

    const request = axiosInstance.get(path, { params }).finally(() => {
        if (pending.get(key) === request) pending.delete(key);
    });
    pending.set(key, request);
    return request;
}

/** 페이지와 검색 조건을 쿼리 문자열로 구성해 목록을 조회한다. */
export function sharedPageGet(path, page, size, filters) {
    const params = new URLSearchParams({ page, size });
    for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined && value !== "") params.append(key, value);
    }
    return sharedGet(path, params);
}
