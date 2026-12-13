import axiosInstance from "../axiosInstance";

// 주가 조회
export const getPrices = (page, size, filters = {}) => {
  const params = new URLSearchParams();
  params.append("page", page);
  params.append("size", size);
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.append(key, value);
  });
  return axiosInstance.get(`/stock-price?${params.toString()}`);
};

// 주가 동기화 (수집)
export const syncPrices = () => axiosInstance.post("/stock-price/sync");

// 주가 스케줄 조회 및 저장
const schedules = "/stock-price/schedules";
export const getSchedules = () => axiosInstance.get(schedules);
export const saveSchedule = (id, data) => id == null
  ? axiosInstance.post(schedules, data)
  : axiosInstance.put(schedules + "/" + id, data);
export const deleteSchedule = id => axiosInstance.delete(schedules + "/" + id);

// 최신 환율 조회
export const getLatestExchangeRate = (base = "USD", target = "KRW") =>
  axiosInstance.get(`/exchange-rate/latest?base=${base}&target=${target}`);

// 환율 이력 조회
export const getExchangeRateHistory = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") searchParams.append(key, value);
  });
  return axiosInstance.get(`/exchange-rate/history?${searchParams.toString()}`);
};

// 환율 동기화
export const syncExchangeRate = (base = "USD", target = "KRW") =>
  axiosInstance.post("/exchange-rate/sync", null, { params: { base, target } });

export const stockPriceService = {
  getPrices,
  syncPrices,
  getSchedules,
  deleteSchedule,
  saveSchedule,
  getLatestExchangeRate,
  getExchangeRateHistory,
  syncExchangeRate,
};

export default stockPriceService;
