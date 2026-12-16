import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Layout from "@/components/Layout";

import Home from "@/pages/Home";
import Products from "@/pages/Products";
import ProductDetail from "@/pages/ProductDetail";
import Cart from "@/pages/Cart";
import Checkout from "@/pages/Checkout";
import OrderHistory from "@/pages/OrderHistory";
import OrderTracker from "@/pages/OrderTracker";
import Profile from "@/pages/Profile";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import OwnerDashboard from "@/pages/OwnerDashboard";
import AdminDashboard from "@/pages/AdminDashboard";
import KasirDashboard from "@/pages/KasirDashboard";

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Toaster position="top-center" richColors />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/produk" element={<Products />} />
              <Route path="/produk/:id" element={<ProductDetail />} />
              <Route path="/keranjang" element={<Cart />} />
              <Route path="/checkout" element={<ProtectedRoute roles={["customer"]}><Checkout /></ProtectedRoute>} />
              <Route path="/pesanan" element={<ProtectedRoute roles={["customer"]}><OrderHistory /></ProtectedRoute>} />
              <Route path="/pesanan/:id" element={<ProtectedRoute><OrderTracker /></ProtectedRoute>} />
              <Route path="/profil" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            </Route>

            <Route path="/dashboard/owner" element={<ProtectedRoute roles={["owner"]}><OwnerDashboard /></ProtectedRoute>} />
            <Route path="/dashboard/admin" element={<ProtectedRoute roles={["owner", "admin"]}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/dashboard/kasir" element={<ProtectedRoute roles={["owner", "admin", "kasir"]}><KasirDashboard /></ProtectedRoute>} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
