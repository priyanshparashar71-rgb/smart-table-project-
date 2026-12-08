import api from './api';

export const getTables = async (params = {}) => {
  const { data } = await api.get('/tables', { params, portal: 'admin' });
  return data;
};

export const verifyTable = async (tableIdentifier) => {
  const { data } = await api.get(`/tables/verify/${encodeURIComponent(tableIdentifier)}`, {
    portal: 'customer',
  });
  return data;
};

export const createTable = async (payload) => {
  const { data } = await api.post(
    '/tables',
    { ...payload, frontendUrl: window.location.origin },
    { portal: 'admin' }
  );
  return data;
};

export const updateTable = async (id, payload) => {
  const { data } = await api.put(
    `/tables/${id}`,
    { ...payload, frontendUrl: window.location.origin },
    { portal: 'admin' }
  );
  return data;
};

export const deleteTable = async (id) => {
  const { data } = await api.delete(`/tables/${id}`, { portal: 'admin' });
  return data;
};

export const downloadSingleTableQR = async (id) => {
  const response = await api.get(`/tables/${id}/qr/download`, {
    responseType: 'blob',
    portal: 'admin',
  });
  return response.data;
};

export const generateAllTableQRs = async () => {
  const { data } = await api.post(
    '/tables/qr/generate-all',
    { frontendUrl: window.location.origin },
    { portal: 'admin' }
  );
  return data;
};

export const downloadAllTableQRsZip = async () => {
  const response = await api.get('/tables/qr/download-all', {
    responseType: 'blob',
    portal: 'admin',
  });
  return response.data;
};
