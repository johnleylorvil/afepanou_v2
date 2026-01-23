import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import '@/App.css';
import Login from './components/Login';
import ManagerDashboard from './components/manager/ManagerDashboard';
import LivreurDashboard from './components/livreur/LivreurDashboard';
import Afepanou from './components/shop/Afepanou';
import Catalog from './components/shop/Catalog';
import ProductDetail from './components/shop/ProductDetail';
import Cart from './components/shop/Cart';
import Checkout from './components/shop/Checkout';
import CategoriesPage from './components/shop/CategoriesPage';
import { Toaster } from '@/components/ui/sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

// Auth Context
export const AuthContext = React.createContext(null);

// Cart wrapper component for Checkout
const CheckoutWrapper = () => {
  const [cart, setCart] = useState([]);
  
  useEffect(() => {
    const savedCart = localStorage.getItem('elogistik_cart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  }, []);

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('elogistik_cart');
    window.dispatchEvent(new Event('cartUpdated'));
  };

  return (
    <Checkout 
      cart={cart} 
      clearCart={clearCart} 
      onBack={() => window.location.href = '/shop/cart'} 
    />
  );
};

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      // Verify token and get user info
      fetch(`${API}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      .then(res => {
        if (res.ok) return res.json();
        throw new Error('Invalid token');
      })
      .then(data => {
        setUser(data);
        setLoading(false);
      })
      .catch(() => {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = (newToken, userData) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-lg text-slate-600">Chargement...</div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      <BrowserRouter>
        <Routes>
          {/* AFEPANOU - E-commerce public routes */}
          <Route path="/shop" element={<Afepanou />} />
          <Route path="/shop/catalog" element={<Catalog />} />
          <Route path="/shop/categories" element={<CategoriesPage />} />
          <Route path="/shop/product/:productId" element={<ProductDetail />} />
          <Route path="/shop/cart" element={<Cart />} />
          <Route path="/shop/checkout" element={<CheckoutWrapper />} />
          
          {/* E-LOGISTIK - Admin routes */}
          <Route path="/admin/login" element={!user ? <Login /> : <Navigate to="/admin" />} />
          <Route
            path="/admin/*"
            element={
              user ? (
                user.role === 'manager' ? (
                  <ManagerDashboard />
                ) : (
                  <LivreurDashboard />
                )
              ) : (
                <Navigate to="/admin/login" />
              )
            }
          />
          
          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/shop" />} />
          <Route path="*" element={<Navigate to="/shop" />} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-right" />
    </AuthContext.Provider>
  );
}

export default App;