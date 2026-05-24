import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { RequireAuth, RequireAdmin } from "@/components/ProtectedRoute";
import Navbar from "@/components/Navbar";
import AdminSidebar from "@/components/AdminSidebar";

import LoginPage from "@/pages/auth/LoginPage";
import RegisterPage from "@/pages/auth/RegisterPage";
import ProductsPage from "@/pages/customer/ProductsPage";
import ProductDetailPage from "@/pages/customer/ProductDetailPage";
import CartPage from "@/pages/customer/CartPage";
import CheckoutPage from "@/pages/customer/CheckoutPage";
import MyOrdersPage from "@/pages/customer/MyOrdersPage";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminProductsPage from "@/pages/admin/AdminProductsPage";
import AdminOrdersPage from "@/pages/admin/AdminOrdersPage";
import AdminInventoryPage from "@/pages/admin/AdminInventoryPage";
import AdminUsersPage from "@/pages/admin/AdminUsersPage";

function CustomerLayout() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen"><Outlet /></main>
    </>
  );
}

function AdminLayout() {
  return (
    <div className="flex min-h-screen bg-[#f5f5f7]">
      <AdminSidebar />
      <main className="flex-1 p-6 overflow-auto"><Outlet /></main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            {/* Auth */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Customer */}
            <Route element={<CustomerLayout />}>
              <Route path="/" element={<ProductsPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/:id" element={<ProductDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
              <Route path="/my-orders" element={<RequireAuth><MyOrdersPage /></RequireAuth>} />
            </Route>

            {/* Admin */}
            <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
              <Route index element={<AdminDashboard />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="inventory" element={<AdminInventoryPage />} />
              <Route path="users" element={<AdminUsersPage />} />
            </Route>
          </Routes>

          <ToastContainer position="top-right" autoClose={3000} hideProgressBar newestOnTop closeOnClick pauseOnHover />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
