import api from './api';

export const paymentService = {
  async getAllPayments() {
    const { data } = await api.get('/payments');
    return Array.isArray(data) ? data : [];
  },

  async getPaymentById(id) {
    const { data } = await api.get(`/payments/${id}`);
    return data;
  },

  async createPayment(payload) {
    const { data } = await api.post('/payments', {
      bookingId: Number(payload.bookingId),
      amount: Number(payload.amount),
    });
    return data;
  },

  async refundPayment(id) {
    const { data } = await api.put(`/payments/${id}/refund`);
    return data;
  },
};
