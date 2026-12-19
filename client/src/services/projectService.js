import api from "./api";

export const projectService = {
  async getProjects(signal) {
    const { data } = await api.get("/projects", { signal });
    return data;
  },

  async getProject(id, signal) {
    const { data } = await api.get(`/projects/${id}`, { signal });
    return data;
  },

  async createProject(payload) {
    const { data } = await api.post("/projects", payload);
    return data;
  },

  async updateProject(id, payload) {
    const { data } = await api.patch(`/projects/${id}`, payload);
    return data;
  },

  async addMember(id, userId) {
    const { data } = await api.post(`/projects/${id}/members`, { userId });
    return data;
  },

  async removeMember(id, userId) {
    const { data } = await api.delete(`/projects/${id}/members/${userId}`);
    return data;
  },

  async archiveProject(id) {
    const { data } = await api.patch(`/projects/${id}/archive`);
    return data;
  },
};
