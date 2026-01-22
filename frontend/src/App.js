import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import CanvasEditor from "@/pages/CanvasEditor";
import PlantsLibraryPage from "@/pages/PlantsLibraryPage";
import ClientsPage from "@/pages/ClientsPage";
import BoundaryPage from "@/pages/BoundaryPage";
import AuthCallback from "@/pages/AuthCallback";
import ProtectedRoute from "@/components/ProtectedRoute";
import { Toaster } from "@/components/ui/sonner";
import "@/App.css";

function AppRouter() {
  const location = useLocation();
  
  // Check URL fragment for session_id synchronously during render
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }
  
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
        <Route path="/clients" element={
          <ProtectedRoute>
            <ClientsPage />
          </ProtectedRoute>
        } />
        <Route path="/boundary/:clientId" element={
          <ProtectedRoute>
            <BoundaryPage />
          </ProtectedRoute>
        } />
        <Route path="/plants-library" element={
          <ProtectedRoute>
            <PlantsLibraryPage />
          </ProtectedRoute>
        } />
        <Route path="/editor/:designId" element={
          <ProtectedRoute>
            <CanvasEditor />
          </ProtectedRoute>
        } />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      <Toaster position="top-right" />
    </>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
    </div>
  );
}

export default App;