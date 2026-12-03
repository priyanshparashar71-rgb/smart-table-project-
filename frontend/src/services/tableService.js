import api from './api';

export const getTables = async (params = {}) => {
  const { data } = await api.get('/tables', { params });
  return data;
};

export const verifyTable = async (tableNumber) => {
  const { data } = await api.get(`/tables/verify/${tableNumber}`);
  return data;
};

export const createTable = async (payload) => {
  const { data } = await api.post('/tables', {
    ...payload,
    frontendUrl: window.location.origin,
  });
  return data;
};

export const updateTable = async (id, payload) => {
  const { data } = await api.put(`/tables/${id}`, {
    ...payload,
    frontendUrl: window.location.origin,
  });
  return data;
};

export const deleteTable = async (id) => {
  const { data } = await api.delete(`/tables/${id}`);
  return data;
};
