import api from './api';

export const authService = {
  async register(payload) {
    const { data } = await api.post('/auth/register', {
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      password: payload.password,
    });
    return data;
  },

  async login(payload) {
    const { data } = await api.post('/auth/login', {
      email: payload.email,
      password: payload.password,
    });
    return data;
  },

  async createAgent(payload) {
    const { data } = await api.post('/auth/agents', {
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      password: payload.password,
    });
    return data;
  },

  async getUsers() {
    const { data } = await api.get('/auth/users');
    return Array.isArray(data) ? data : [];
  },

  async activateUser(id) {
    const { data } = await api.put(`/auth/users/${id}/activate`);
    return data;
  },

  async deactivateUser(id) {
    const { data } = await api.put(`/auth/users/${id}/deactivate`);
    return data;
  },
};
