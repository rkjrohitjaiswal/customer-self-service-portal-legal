import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { RequestsListPage } from './pages/RequestsListPage';
import { RequestDetailPage } from './pages/RequestDetailPage';
import { NewRequestPage } from './pages/NewRequestPage';

export const AppRoutes: React.FC = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />

    <Route
      path="/dashboard"
      element={
        <ProtectedRoute>
          <Layout>
            <DashboardPage />
          </Layout>
        </ProtectedRoute>
      }
    />

    <Route
      path="/requests"
      element={
        <ProtectedRoute>
          <Layout>
            <RequestsListPage />
          </Layout>
        </ProtectedRoute>
      }
    />

    <Route
      path="/requests/new"
      element={
        <ProtectedRoute>
          <Layout>
            <NewRequestPage />
          </Layout>
        </ProtectedRoute>
      }
    />

    <Route
      path="/requests/:id"
      element={
        <ProtectedRoute>
          <Layout>
            <RequestDetailPage />
          </Layout>
        </ProtectedRoute>
      }
    />

    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
