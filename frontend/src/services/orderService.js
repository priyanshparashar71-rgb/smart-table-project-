import api from './api';

export const placeOrder = async (payload) => {
  const { data } = await api.post('/orders', payload);
  return data;
};

export const trackOrder = async (orderNumber) => {
  const { data } = await api.get(`/orders/track/${orderNumber}`);
  return data;
};

export const getOrders = async (params = {}) => {
  const { data } = await api.get('/orders', { params });
  return data;
};

export const getOrderById = async (id) => {
  const { data } = await api.get(`/orders/${id}`);
  return data;
};

export const updateOrderStatus = async (id, status) => {
  const { data } = await api.patch(`/orders/${id}/status`, { status });
  return data;
};
