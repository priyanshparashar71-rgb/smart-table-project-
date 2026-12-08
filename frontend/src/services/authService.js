import api from './api';

export const loginCustomerAccount = async (credentials) => {
  const { data } = await api.post('/customer/auth/login', credentials, { portal: 'customer' });
  return data;
};

export const registerCustomerAccount = async (payload) => {
  const { data } = await api.post('/customer/auth/register', payload, { portal: 'customer' });
  return data;
};

export const fetchCurrentCustomer = async () => {
  const { data } = await api.get('/customer/auth/me', { portal: 'customer' });
  return data;
};

export const loginAdminAccount = async (credentials) => {
  const { data } = await api.post('/admin/auth/login', credentials, { portal: 'admin' });
  return data;
};

export const fetchCurrentAdmin = async () => {
  const { data } = await api.get('/admin/auth/me', { portal: 'admin' });
  return data;
};

export const loginKitchenAccount = async (credentials) => {
  const { data } = await api.post('/kitchen/auth/login', credentials, { portal: 'kitchen' });
  return data;
};

export const fetchCurrentKitchen = async () => {
  const { data } = await api.get('/kitchen/auth/me', { portal: 'kitchen' });
  return data;
};

export const logoutStaff = async (portal = 'admin') => {
  const { data } = await api.post('/auth/logout', {}, { portal });
  return data;
};
