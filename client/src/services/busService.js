import api from './api';

export const busService = {
  async getAllBuses() {
    const { data } = await api.get('/buses');
    return Array.isArray(data) ? data : [];
  },

  async getBusById(id) {
    const { data } = await api.get(`/buses/${id}`);
    return data;
  },

  async createBus(payload) {
    const { data } = await api.post('/buses', {
      plateNumber: payload.plateNumber,
      model: payload.model,
      seatCapacity: Number(payload.seatCapacity),
    });
    return data;
  },

  async updateBus(id, payload) {
    const { data } = await api.put(`/buses/${id}`, {
      plateNumber: payload.plateNumber,
      model: payload.model,
      seatCapacity: Number(payload.seatCapacity),
    });
    return data;
  },

  // Matches BusResource @DELETE @Path("/{id}")
  async deactivateBus(id) {
    await api.delete(`/buses/${id}`);
  },

  // Matches BusResource @POST @Path("/{id}/activate")
  async activateBus(id) {
    const { data } = await api.post(`/buses/${id}/activate`);
    return data;
  },
};
