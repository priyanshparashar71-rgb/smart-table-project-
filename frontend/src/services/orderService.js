import api from './api';

export const placeOrder = async (payload) => {
  const { data } = await api.post('/orders', payload, { portal: 'customer' });
  return data;
};

export const trackOrder = async (orderNumber) => {
  const { data } = await api.get(`/orders/track/${orderNumber}`, { portal: 'customer' });
  return data;
};

export const getOrders = async (params = {}) => {
  const { data } = await api.get('/orders', { params, portal: 'admin' });
  return data;
};

export const getOrderById = async (id) => {
  const { data } = await api.get(`/orders/${id}`, { portal: 'admin' });
  return data;
};

export const updateOrderStatus = async (id, status) => {
  const { data } = await api.patch(`/orders/${id}/status`, { status }, { portal: 'admin' });
  return data;
};
