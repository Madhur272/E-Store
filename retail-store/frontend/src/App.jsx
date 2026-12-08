import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import StorefrontPage from './pages/StorefrontPage';
import ProductDetailPage from './pages/ProductDetailPage';
import AboutPage from './pages/AboutPage';
import CustomerProfilePage from './pages/CustomerProfilePage';
import CustomerWishlistPage from './pages/CustomerWishlistPage';
import CustomerOrdersPage from './pages/CustomerOrdersPage';
import CustomerCheckoutPage from './pages/CustomerCheckoutPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminOrdersPage from './pages/AdminOrdersPage';
import AdminWishlistPage from './pages/AdminWishlistPage';
import AdminProfilePage from './pages/AdminProfilePage';
import ProtectedRoute from './components/common/ProtectedRoute';
import { CustomerProvider } from './components/customer/CustomerContext';
import CartDrawer from './components/customer/CartDrawer';

export default function App() {
  return (
    <BrowserRouter>
      <CustomerProvider>
        <Routes>
          {/* Public Customer Routes */}
          <Route path="/" element={<StorefrontPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/profile" element={<CustomerProfilePage />} />
          <Route path="/wishlist" element={<CustomerWishlistPage />} />
          <Route path="/orders" element={<CustomerOrdersPage />} />
          <Route path="/checkout" element={<CustomerCheckoutPage />} />

          {/* Seller Admin Routes */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <ProtectedRoute>
                <AdminOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/wishlist"
            element={
              <ProtectedRoute>
                <AdminWishlistPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/profile"
            element={
              <ProtectedRoute>
                <AdminProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <CartDrawer />
      </CustomerProvider>
    </BrowserRouter>
  );
}