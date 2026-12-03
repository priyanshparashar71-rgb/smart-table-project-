import api from './api';

export const loginStaff = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data;
};

export const fetchCurrentStaff = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export const logoutStaff = async () => {
  const { data } = await api.post('/auth/logout');
  return data;
};
