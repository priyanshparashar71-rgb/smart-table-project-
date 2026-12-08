import api from './api';

export const getKitchenOrders = async (status = 'Active') => {
  const { data } = await api.get('/kitchen/orders', {
    params: { status },
    portal: 'kitchen',
  });
  return data;
};

export const updateKitchenOrderStatus = async (orderId, status) => {
  const { data } = await api.patch(
    `/kitchen/orders/${orderId}/status`,
    { status },
    { portal: 'kitchen' }
  );
  return data;
};
