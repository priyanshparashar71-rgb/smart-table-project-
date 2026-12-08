import api from './api';

// Kitchen Staff Management
export const getKitchenStaffList = async () => {
  const { data } = await api.get('/admin/staff', { portal: 'admin' });
  return data;
};

export const createKitchenStaff = async (payload) => {
  const { data } = await api.post('/admin/staff', payload, { portal: 'admin' });
  return data;
};

export const updateKitchenStaff = async (id, payload) => {
  const { data } = await api.put(`/admin/staff/${id}`, payload, { portal: 'admin' });
  return data;
};

export const resetKitchenStaffPassword = async (id, newPassword) => {
  const { data } = await api.patch(
    `/admin/staff/${id}/reset-password`,
    { newPassword },
    { portal: 'admin' }
  );
  return data;
};

export const deleteKitchenStaff = async (id) => {
  const { data } = await api.delete(`/admin/staff/${id}`, { portal: 'admin' });
  return data;
};

// Customer Management
export const getCustomersList = async (search = '') => {
  const params = search ? { search } : {};
  const { data } = await api.get('/admin/customers', { params, portal: 'admin' });
  return data;
};

export const toggleCustomerStatus = async (id, isActive) => {
  const { data } = await api.patch(
    `/admin/customers/${id}/status`,
    { isActive },
    { portal: 'admin' }
  );
  return data;
};

// Category Management
export const getAdminCategories = async () => {
  const { data } = await api.get('/admin/categories', { portal: 'admin' });
  return data;
};

export const createCategory = async (payload) => {
  const { data } = await api.post('/admin/categories', payload, { portal: 'admin' });
  return data;
};

export const updateCategory = async (id, payload) => {
  const { data } = await api.put(`/admin/categories/${id}`, payload, { portal: 'admin' });
  return data;
};

export const deleteCategory = async (id) => {
  const { data } = await api.delete(`/admin/categories/${id}`, { portal: 'admin' });
  return data;
};

// Restaurant Settings
export const getAdminSettings = async () => {
  const { data } = await api.get('/admin/settings', { portal: 'admin' });
  return data;
};

export const updateAdminSettings = async (payload) => {
  const { data } = await api.put('/admin/settings', payload, { portal: 'admin' });
  return data;
};

// Sales Reports
export const getSalesReport = async (params = {}) => {
  const { data } = await api.get('/admin/reports/sales', { params, portal: 'admin' });
  return data;
};
