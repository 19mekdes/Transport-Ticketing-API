import { useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import { useToast } from '../hooks/useToast';

import LandingPage from '../pages/public/LandingPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import UnauthorizedPage from '../pages/auth/UnauthorizedPage';

import PassengerDashboard from '../pages/passenger/PassengerDashboard';
import SearchTripsPage from '../pages/passenger/SearchTripsPage';
import MyBookingsPage from '../pages/passenger/MyBookingsPage';

import AgentDashboard from '../pages/agent/AgentDashboard';
import AgentBookingsPage from '../pages/agent/AgentBookingsPage';
import WalkInBookingPage from '../pages/agent/WalkInBookingPage';
import AgentPaymentsPage from '../pages/agent/AgentPaymentsPage';

import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import AdminRoutesPage from '../pages/admin/AdminRoutesPage';
import AdminBusesPage from '../pages/admin/AdminBusesPage';
import AdminTripsPage from '../pages/admin/AdminTripsPage';

export default function AppRoutes() {
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    const onUnauthorized = (e) => {
      toast.warning(e?.detail?.message || 'Session expired. Please sign in again.');
      navigate('/login', { replace: true });
    };
    const onForbidden = (e) => {
      toast.error(e?.detail?.message || 'You do not have permission for that action.');
    };

    window.addEventListener('auth:unauthorized', onUnauthorized);
    window.addEventListener('auth:forbidden', onForbidden);
    return () => {
      window.removeEventListener('auth:unauthorized', onUnauthorized);
      window.removeEventListener('auth:forbidden', onForbidden);
    };
  }, [navigate, toast]);

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Passenger Routes */}
      <Route element={<ProtectedRoute allowedRoles={['PASSENGER']} />}>
        <Route path="/passenger" element={<PassengerDashboard />} />
        <Route path="/passenger/search" element={<SearchTripsPage />} />
        <Route path="/passenger/bookings" element={<MyBookingsPage />} />
      </Route>

      {/* Agent Routes */}
      <Route element={<ProtectedRoute allowedRoles={['AGENT']} />}>
        <Route path="/agent" element={<AgentDashboard />} />
        <Route
          path="/agent/bookings"
          element={<AgentBookingsPage roleTitle="Agent" />}
        />
        <Route path="/agent/walk-in" element={<WalkInBookingPage />} />
        <Route
          path="/agent/payments"
          element={<AgentPaymentsPage allowRefund={false} />}
        />
      </Route>

      {/* Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/routes" element={<AdminRoutesPage />} />
        <Route path="/admin/buses" element={<AdminBusesPage />} />
        <Route path="/admin/trips" element={<AdminTripsPage />} />
        <Route
          path="/admin/bookings"
          element={<AgentBookingsPage roleTitle="Administrator" />}
        />
        <Route
          path="/admin/payments"
          element={<AgentPaymentsPage allowRefund />}
        />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
