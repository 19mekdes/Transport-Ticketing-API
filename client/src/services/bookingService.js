import api from './api';

export const bookingService = {
  // AGENT or ADMIN only
  async getAllBookings() {
    const { data } = await api.get('/bookings');
    return Array.isArray(data) ? data : [];
  },

  // PASSENGER (own bookings) or AGENT/ADMIN
  async getBookingById(id) {
    const { data } = await api.get(`/bookings/${id}`);
    return data;
  },

  // Matches BookingResource @GET @Path("/trip/{tripId}/booked-seats")
  async getBookedSeats(tripId) {
    const { data } = await api.get(`/bookings/trip/${tripId}/booked-seats`);
    return Array.isArray(data) ? data : [];
  },

  // PASSENGER only
  async createReservation(payload) {
    const { data } = await api.post('/bookings', {
      tripId: Number(payload.tripId),
      seatNumber: Number(payload.seatNumber),
      passengerName: payload.passengerName,
      passengerPhone: payload.passengerPhone,
    });
    return data;
  },

  // AGENT or ADMIN only
  async createWalkInBooking(payload) {
    const { data } = await api.post('/bookings/walk-in', {
      tripId: Number(payload.tripId),
      seatNumber: Number(payload.seatNumber),
      passengerName: payload.passengerName,
      passengerPhone: payload.passengerPhone,
    });
    return data;
  },

  // PASSENGER only
  async cancelBooking(id) {
    const { data } = await api.put(`/bookings/${id}/cancel`);
    return data;
  },

  // AGENT or ADMIN only
  async checkInBooking(id) {
    const { data } = await api.put(`/bookings/${id}/check-in`);
    return data;
  },
};
