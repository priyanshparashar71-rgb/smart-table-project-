import api from './api';

export const getDashboardStats = async () => {
  const { data } = await api.get('/dashboard/stats');
  return data;
};

export const getRevenueOverview = async (days = 7) => {
  const { data } = await api.get('/dashboard/revenue', { params: { days } });
  return data;
};

export const getPopularItems = async (limit = 6) => {
  const { data } = await api.get('/dashboard/popular-items', { params: { limit } });
  return data;
};
