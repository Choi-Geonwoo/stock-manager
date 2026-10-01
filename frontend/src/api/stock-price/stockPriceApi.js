import axiosInstance from "../axiosInstance";

const PATH = "/stock-price";

export const stockPriceService = {
  getPrices: (page = 1, size = 10, filters = {}) =>
    axiosInstance.get(PATH, { params: { page, size, ...filters } }),
  syncPrices: () => axiosInstance.post(`${PATH}/sync`),
};
