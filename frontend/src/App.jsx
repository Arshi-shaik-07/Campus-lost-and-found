import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Navbar from './components/Navbar';
import Footer from './components/Footer';

import Home            from './pages/Home';
import Login           from './pages/Login';
import Register        from './pages/Register';
import AdminLogin      from './pages/AdminLogin';
import AdminRegister   from './pages/AdminRegister';
import ReportLost      from './pages/ReportLost';
import ReportFound     from './pages/ReportFound';
import SearchItems     from './pages/SearchItems';
import StudentDashboard from './pages/StudentDashboard';
import AdminDashboard  from './pages/AdminDashboard';
import ClaimItem       from './pages/ClaimItem';
import Notifications   from './pages/Notifications';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return children;
  return user ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return children;
  if (!user) return <Navigate to="/admin-login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/"            element={<Home />} />
          <Route path="/login"       element={<Login />} />
          <Route path="/register"    element={<Register />} />
          <Route path="/admin-login"     element={<AdminLogin />} />
          <Route path="/admin-register"  element={<AdminRegister />} />
          <Route path="/search"      element={<SearchItems />} />

          <Route path="/report-lost" element={
            <ProtectedRoute><ReportLost /></ProtectedRoute>
          } />
          <Route path="/report-found" element={
            <ProtectedRoute><ReportFound /></ProtectedRoute>
          } />
          <Route path="/claim/:foundItemId" element={
            <ProtectedRoute><ClaimItem /></ProtectedRoute>
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute><StudentDashboard /></ProtectedRoute>
          } />
          <Route path="/notifications" element={
            <ProtectedRoute><Notifications /></ProtectedRoute>
          } />
          <Route path="/admin" element={
            <AdminRoute><AdminDashboard /></AdminRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="page-narrow" style={{ textAlign: 'center', marginTop: 60 }}>
          <h1 style={{ fontSize: 24, marginBottom: 12 }}>Something went wrong</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>
            Please refresh the page to try again.
          </p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
