import api from './api';

export const getMenuItems = async (params = {}) => {
  const { data } = await api.get('/menu', { params, portal: 'customer' });
  return data;
};

export const getMenuItemById = async (id) => {
  const { data } = await api.get(`/menu/${id}`, { portal: 'customer' });
  return data;
};

export const createMenuItem = async (formData) => {
  const { data } = await api.post('/menu', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    portal: 'admin',
  });
  return data;
};

export const updateMenuItem = async (id, formDataOrJson) => {
  const isFormData = formDataOrJson instanceof FormData;
  const { data } = await api.put(`/menu/${id}`, formDataOrJson, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
    portal: 'admin',
  });
  return data;
};

export const deleteMenuItem = async (id) => {
  const { data } = await api.delete(`/menu/${id}`, { portal: 'admin' });
  return data;
};
