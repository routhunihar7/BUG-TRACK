import api from "./api";

export const userService = {
  async getUsers(signal) {
    const { data } = await api.get("/users", { signal });
    return data;
  },

  async getProfile(signal) {
    const { data } = await api.get("/users/me", { signal });
    return data;
  },

  async updateProfile(payload) {
    const { data } = await api.patch("/users/me", { name: payload.name });
    return data;
  },

  async updateUserRole(id, role) {
    const { data } = await api.patch(`/users/${id}/role`, { role });
    return data;
  },

  async updateUserStatus(id, isActive) {
    const { data } = await api.patch(`/users/${id}/status`, { isActive });
    return data;
  },
};
