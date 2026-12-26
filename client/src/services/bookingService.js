import api from './api';

export const bookingService = {
  async getAllBookings() {
    const { data } = await api.get('/bookings');
    return Array.isArray(data) ? data : [];
  },
  async getBookingById(id) {
    const { data } = await api.get(`/bookings/${id}`);
    return data;
  },
  async getBookedSeats(tripId) {
    const { data } = await api.get(`/bookings/trip/${tripId}/booked-seats`);
    return Array.isArray(data) ? data : [];
  },
  async createReservation(payload) {
    const { data } = await api.post('/bookings', {
      tripId: Number(payload.tripId),
      seatNumber: Number(payload.seatNumber),
      passengerName: payload.passengerName,
      passengerPhone: payload.passengerPhone,
    });
    return data;
  },
  async createWalkInBooking(payload) {
    const { data } = await api.post('/bookings/walk-in', {
      tripId: Number(payload.tripId),
      seatNumber: Number(payload.seatNumber),
      passengerName: payload.passengerName,
      passengerPhone: payload.passengerPhone,
    });
    return data;
  },
  async cancelBooking(id) {
    const { data } = await api.put(`/bookings/${id}/cancel`);
    return data;
  },
  async checkInBooking(id) {
    const { data } = await api.put(`/bookings/${id}/check-in`);
    return data;
  },
};
