import api from "./api";

export const dashboardService = {
  async getStats(signal) {
    const { data } = await api.get("/dashboard/stats", { signal });
    return data;
  },

  async getAnalytics(signal) {
    const { data } = await api.get("/dashboard/analytics", { signal });
    return data;
  },
};
