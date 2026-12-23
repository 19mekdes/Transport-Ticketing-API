import api from './api';

export const routeService = {
  async getAllRoutes() {
    const { data } = await api.get('/routes');
    return Array.isArray(data) ? data : [];
  },

  async getRouteById(id) {
    const { data } = await api.get(`/routes/${id}`);
    return data;
  },

  async createRoute(payload) {
    const { data } = await api.post('/routes', {
      originCity: payload.originCity,
      destinationCity: payload.destinationCity,
    });
    return data;
  },

  async updateRoute(id, payload) {
    const { data } = await api.put(`/routes/${id}`, {
      originCity: payload.originCity,
      destinationCity: payload.destinationCity,
    });
    return data;
  },

  // Matches RouteResource @DELETE @Path("/{id}")
  async deactivateRoute(id) {
    await api.delete(`/routes/${id}`);
  },

  // Matches RouteResource @POST @Path("/{id}/activate")
  async activateRoute(id) {
    const { data } = await api.post(`/routes/${id}/activate`);
    return data;
  },
};
