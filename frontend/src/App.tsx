import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Toast } from './components/Toast';
import { AuthProvider } from './context/AuthContext';
import { SparkProvider } from './context/SparkContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AdminEventsPage } from './pages/AdminEventsPage';
import { EventsPage } from './pages/EventsPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { RegisterPage } from './pages/RegisterPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <SparkProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route element={<ProtectedRoute />}>
                  <Route element={<Layout />}>
                    <Route path="/events" element={<EventsPage />} />
                    <Route path="/bookings" element={<MyBookingsPage />} />
                    <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
                      <Route path="/admin" element={<AdminEventsPage />} />
                    </Route>
                  </Route>
                </Route>

                <Route path="/" element={<Navigate to="/events" replace />} />
                <Route path="*" element={<Navigate to="/events" replace />} />
              </Routes>
            </BrowserRouter>
            <Toast />
          </SparkProvider>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
