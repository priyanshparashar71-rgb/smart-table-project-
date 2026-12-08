import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { CartProvider } from './context/CartContext';
import ToastContainer from './components/ToastContainer';
import ProtectedRoute from './components/ProtectedRoute';

import CustomerLayout from './layouts/CustomerLayout';
import AdminLayout from './layouts/AdminLayout';
import KitchenLayout from './layouts/KitchenLayout';

import HomePage from './pages/HomePage';
import ReviewsPage from './pages/ReviewsPage';

// Customer Portal
import CustomerLoginPage from './pages/customer/CustomerLoginPage';
import CustomerRegisterPage from './pages/customer/CustomerRegisterPage';
import CustomerMenuPage from './pages/customer/CustomerMenuPage';
import CustomerCartPage from './pages/customer/CustomerCartPage';
import CustomerOrdersPage from './pages/customer/CustomerOrdersPage';
import CustomerProfilePage from './pages/customer/CustomerProfilePage';

// Admin Portal
import AdminLoginPage from './pages/admin/AdminLoginPage';
import DashboardPage from './pages/admin/DashboardPage';
import TablesPage from './pages/admin/TablesPage';
import MenuPage from './pages/admin/MenuPage';
import OrdersPage from './pages/admin/OrdersPage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminStaffPage from './pages/admin/AdminStaffPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

// Kitchen Portal
import KitchenLoginPage from './pages/kitchen/KitchenLoginPage';
import KitchenDashboardPage from './pages/kitchen/KitchenDashboardPage';
import KitchenOrdersPage from './pages/kitchen/KitchenOrdersPage';
import KitchenCompletedPage from './pages/kitchen/KitchenCompletedPage';

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <ToastContainer />
            <Routes>
              {/* Portal Selection Gateway */}
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<Navigate to="/" replace />} />

              {/* Customer Portal & QR Table Routes */}
              <Route element={<CustomerLayout />}>
                <Route path="/table/:tableId" element={<CustomerMenuPage />} />
                <Route path="/menu" element={<CustomerMenuPage />} />
                <Route path="/menu/:tableId" element={<CustomerMenuPage />} />
                <Route path="/reviews" element={<ReviewsPage />} />

                <Route path="/customer/login" element={<CustomerLoginPage />} />
                <Route path="/customer/register" element={<CustomerRegisterPage />} />
                <Route path="/customer/menu" element={<CustomerMenuPage />} />
                <Route path="/customer/cart" element={<CustomerCartPage />} />
                <Route path="/customer/orders" element={<CustomerOrdersPage />} />
                <Route
                  path="/customer/profile"
                  element={
                    <ProtectedRoute portal="customer">
                      <CustomerProfilePage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* Kitchen Staff Portal */}
              <Route path="/kitchen/login" element={<KitchenLoginPage />} />
              <Route
                path="/kitchen"
                element={
                  <ProtectedRoute portal="kitchen">
                    <KitchenLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/kitchen/dashboard" replace />} />
                <Route path="dashboard" element={<KitchenDashboardPage />} />
                <Route path="orders" element={<KitchenOrdersPage />} />
                <Route path="completed" element={<KitchenCompletedPage />} />
              </Route>

              {/* Admin Portal */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute portal="admin">
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="menu" element={<MenuPage />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="tables" element={<TablesPage />} />
                <Route path="customers" element={<AdminCustomersPage />} />
                <Route path="staff" element={<AdminStaffPage />} />
                <Route path="reviews" element={<AdminReviewsPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
