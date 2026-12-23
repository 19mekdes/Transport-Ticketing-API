import api from './api';

export const tripService = {
  async getAllTrips() {
    const { data } = await api.get('/trips');
    return Array.isArray(data) ? data : [];
  },

  async getTripById(id) {
    const { data } = await api.get(`/trips/${id}`);
    return data;
  },

  async createTrip(payload) {
    const { data } = await api.post('/trips', {
      routeId: Number(payload.routeId),
      busId: Number(payload.busId),
      departureTime: payload.departureTime,
      arrivalTime: payload.arrivalTime,
      fare: Number(payload.fare),
    });
    return data;
  },

  async updateTrip(id, payload) {
    const { data } = await api.put(`/trips/${id}`, {
      routeId: Number(payload.routeId),
      busId: Number(payload.busId),
      departureTime: payload.departureTime,
      arrivalTime: payload.arrivalTime,
      fare: Number(payload.fare),
    });
    return data;
  },

  async updateTripStatus(id, status) {
    const { data } = await api.patch(`/trips/${id}/status`, { status });
    return data;
  },
};
