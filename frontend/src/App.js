import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "../src/components/ui/sonner";
import { LanguageProvider } from "./contexts/LanguageContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { DashboardPage } from "./pages/DashboardPage";
import { SeedsPage } from "./pages/SeedsPage";
import { PestsPage } from "./pages/PestsPage";
import { InfectionsPage } from "./pages/InfectionsPage";
import { NutrientsPage } from "./pages/NutrientsPage";
import { DiagnosisPage } from "./pages/DiagnosisPage";
import { ConsultationPage } from "./pages/ConsultationPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SoilCalculatorPage } from "./pages/SoilCalculatorPage";
import { Loader2 } from "lucide-react";

// Protected Route Component
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#2D5A27]" />
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
}

// Public Route - Redirect to dashboard if logged in
function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#2D5A27]" />
      </div>
    );
  }
  
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
}

function AppContent() {
  return (
    <div className="App min-h-screen flex flex-col bg-[#F7F6F2]">
      <Header />
      <main className="flex-1">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={
            <PublicRoute>
              <LoginPage />
            </PublicRoute>
          } />
          <Route path="/register" element={
            <PublicRoute>
              <RegisterPage />
            </PublicRoute>
          } />
          
          {/* Protected Routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          } />
          <Route path="/seeds" element={
            <ProtectedRoute>
              <SeedsPage />
            </ProtectedRoute>
          } />
          <Route path="/pests" element={
            <ProtectedRoute>
              <PestsPage />
            </ProtectedRoute>
          } />
          <Route path="/infections" element={
            <ProtectedRoute>
              <InfectionsPage />
            </ProtectedRoute>
          } />
          <Route path="/nutrients" element={
            <ProtectedRoute>
              <NutrientsPage />
            </ProtectedRoute>
          } />
          <Route path="/diagnosis" element={
            <ProtectedRoute>
              <DiagnosisPage />
            </ProtectedRoute>
          } />
          <Route path="/consultation" element={
            <ProtectedRoute>
              <ConsultationPage />
            </ProtectedRoute>
          } />
          <Route path="/profile" element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          } />
          <Route path="/soil-calculator" element={
            <ProtectedRoute>
              <SoilCalculatorPage />
            </ProtectedRoute>
          } />
          
          {/* Catch all - redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <Toaster position="top-right" richColors />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}

export default App;
