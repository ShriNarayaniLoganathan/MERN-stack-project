import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import DriverAuthPage from "./pages/DriverAuthPage";
import DriverDashboardPage from "./pages/DriverDashboardPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";

export default function App() {
  const {
    user,
    token,
    driver,
    driverToken,
    isReady,
  } = useAuth();
  const adminToken = localStorage.getItem("adminToken");

  if (!isReady) {
    return (
      <div className="app-shell">
        <p>Loading your cab booking experience...</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          user && token ? (
            <Navigate to="/dashboard" replace />
          ) : driver && driverToken ? (
            <Navigate to="/driver/dashboard" replace />
          ) : (
            <AuthPage />
          )
        }
      />

      <Route
        path="/dashboard"
        element={
          user && token ? (
            <DashboardPage />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />

      <Route
        path="/driver"
        element={
          driver && driverToken ? (
            <Navigate to="/driver/dashboard" replace />
          ) : (
            <DriverAuthPage />
          )
        }
      />

      <Route
        path="/driver/dashboard"
        element={
          driver && driverToken ? (
            <DriverDashboardPage />
          ) : (
            <Navigate to="/driver" replace />
          )
        }
      />

      <Route
      path="/admin"
      element={
        adminToken ? (
        <Navigate to="/admin/dashboard" replace />
      ) : (
      <AdminLoginPage />
    )
    }
    />
    <Route
    path="/admin/dashboard"
    element={<AdminDashboardPage />}
    />
    <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    );
  }