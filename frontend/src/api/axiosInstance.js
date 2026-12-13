/**
 * 백엔드 요청의 기본 주소와 공통 헤더를 설정한다.
 */

import axios from "axios";
import { getApiErrorMessage } from "../utils/apiError";

const BASE_URL = import.meta.env.VITE_API_BASE_URL
  || (import.meta.env.DEV ? "/api" : "http://127.0.0.1:8000");

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalizedError = new Error(getApiErrorMessage(error));
    normalizedError.status = error?.response?.status ?? null;
    normalizedError.originalError = error;
    return Promise.reject(normalizedError);
  },
);

export default axiosInstance;
