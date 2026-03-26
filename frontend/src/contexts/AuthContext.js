import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('ocf-spin-token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API}/farmers/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(response.data);
    } catch (error) {
      console.error('Profile fetch error:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (mobile, password) => {
    const response = await axios.post(`${API}/auth/login`, { mobile, password });
    const { token: newToken, farmer } = response.data;
    localStorage.setItem('ocf-spin-token', newToken);
    setToken(newToken);
    setUser(farmer);
    return farmer;
  };

  const register = async (data) => {
    const response = await axios.post(`${API}/auth/register`, data);
    const { token: newToken, farmer } = response.data;
    localStorage.setItem('ocf-spin-token', newToken);
    setToken(newToken);
    setUser(farmer);
    return farmer;
  };

  const logout = () => {
    localStorage.removeItem('ocf-spin-token');
    setToken(null);
    setUser(null);
  };

  const updateProfile = async (data) => {
    const response = await axios.put(`${API}/farmers/profile`, data, {
      headers: { Authorization: `Bearer ${token}` }
    });
    setUser(response.data);
    return response.data;
  };

  const hasActiveSubscription = () => {
    if (!user) return false;
    if (user.carbon_credits_enrolled) return true;
    if (user.subscription?.active) {
      const expiresAt = new Date(user.subscription.expires_at);
      return expiresAt > new Date();
    }
    return false;
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      register,
      logout,
      updateProfile,
      hasActiveSubscription,
      refreshProfile: fetchProfile
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
