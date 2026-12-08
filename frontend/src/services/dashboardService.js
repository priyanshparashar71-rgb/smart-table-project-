import api from './api';

export const getDashboardStats = async () => {
  const { data } = await api.get('/dashboard/stats', { portal: 'admin' });
  return data;
};

export const getRevenueOverview = async (days = 7) => {
  const { data } = await api.get('/dashboard/revenue', { params: { days }, portal: 'admin' });
  return data;
};

export const getPopularItems = async (limit = 6) => {
  const { data } = await api.get('/dashboard/popular-items', { params: { limit }, portal: 'admin' });
  return data;
};
