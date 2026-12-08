import api from './api';

export const getPublicSettings = async () => {
  const { data } = await api.get('/settings/public', { portal: 'customer' });
  return data;
};

export const getPublicCategories = async () => {
  const { data } = await api.get('/categories', { portal: 'customer' });
  return data;
};

export const getCustomerProfile = async () => {
  const { data } = await api.get('/customer/profile', { portal: 'customer' });
  return data;
};

export const updateCustomerProfile = async (payload) => {
  const { data } = await api.put('/customer/profile', payload, { portal: 'customer' });
  return data;
};

export const getCustomerOrders = async () => {
  const { data } = await api.get('/customer/orders', { portal: 'customer' });
  return data;
};
