import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

const PORTAL_LOGIN_ROUTES = {
  admin: '/admin/login',
  kitchen: '/kitchen/login',
  customer: '/customer/login',
};

const ProtectedRoute = ({ children, portal = 'admin' }) => {
  const { sessions, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullScreen label="Verifying session..." />;
  }

  const activeUser = sessions[portal];
  if (!activeUser || activeUser.role !== portal) {
    return (
      <Navigate
        to={PORTAL_LOGIN_ROUTES[portal] || '/'}
        state={{ from: location }}
        replace
      />
    );
  }

  return children;
};

export default ProtectedRoute;
