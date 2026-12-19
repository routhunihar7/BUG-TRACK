import api from "./api";

const cleanParams = (params = {}) => {
  const cleaned = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      cleaned[key] = value;
    }
  });
  return cleaned;
};

export const bugService = {
  async getBugs(params = {}, signal) {
    const { data } = await api.get("/bugs", {
      params: cleanParams(params),
      signal,
    });
    return data;
  },

  async getMyBugs(params = {}, signal) {
    const { data } = await api.get("/bugs/assigned/me", {
      params: cleanParams(params),
      signal,
    });
    return data;
  },

  async getAllMatchingBugs(params = {}, maxPages = 20) {
    const baseParams = cleanParams({ ...params, limit: 100, page: 1 });
    const first = await api.get("/bugs", { params: baseParams });
    const allBugs = [...(first.data.bugs || [])];
    const total = first.data.total ?? allBugs.length;
    const totalPages = first.data.totalPages ?? 1;
    const pagesToFetch = Math.min(totalPages, maxPages);

    for (let page = 2; page <= pagesToFetch; page += 1) {
      const res = await api.get("/bugs", {
        params: { ...baseParams, page },
      });
      allBugs.push(...(res.data.bugs || []));
    }

    return {
      bugs: allBugs,
      total,
      isTruncated: totalPages > maxPages,
    };
  },

  async getBug(id, signal) {
    const { data } = await api.get(`/bugs/${id}`, { signal });
    return data;
  },

  async createBug(payload) {
    const { data } = await api.post("/bugs", payload);
    return data;
  },

  async updateBug(id, payload) {
    const { data } = await api.patch(`/bugs/${id}`, payload);
    return data;
  },

  async deleteBug(id) {
    const { data } = await api.delete(`/bugs/${id}`);
    return data;
  },

  async assignBug(id, assignedTo) {
    const { data } = await api.patch(`/bugs/${id}/assign`, { assignedTo });
    return data;
  },

  async updateStatus(id, status) {
    const { data } = await api.patch(`/bugs/${id}/status`, { status });
    return data;
  },

  // Comments
  async getComments(bugId, signal) {
    const { data } = await api.get(`/bugs/${bugId}/comments`, { signal });
    return data;
  },

  async addComment(bugId, content) {
    const { data } = await api.post(`/bugs/${bugId}/comments`, { content });
    return data;
  },

  async updateComment(bugId, commentId, content) {
    const { data } = await api.patch(
      `/bugs/${bugId}/comments/${commentId}`,
      { content }
    );
    return data;
  },

  async deleteComment(bugId, commentId) {
    const { data } = await api.delete(`/bugs/${bugId}/comments/${commentId}`);
    return data;
  },

  // Activities
  async getActivities(bugId, signal) {
    const { data } = await api.get(`/bugs/${bugId}/activities`, { signal });
    return data;
  },
};
