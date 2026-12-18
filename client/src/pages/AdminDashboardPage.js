
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../services/api";
import "./Admin.css";

const vehicleIcons = {
  Mini: "🚗",
  Sedan: "🚘",
  SUV: "🚙",
  Auto: "🛺",
  Bike: "🏍️",
  SheRide: "💜",
};

export default function AdminDashboardPage() {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const adminToken = localStorage.getItem("adminToken");
  const adminData = JSON.parse(
    localStorage.getItem("adminData") || "{}"
  );

  useEffect(() => {
    if (!adminToken) {
      navigate("/admin", { replace: true });
      return;
    }

    const fetchDashboard = async () => {
      try {
        const response = await adminApi.getDashboard(adminToken);
        setStats(response.data.stats);
      } catch (err) {
        if (err.response?.status === 401 || err.response?.status === 403) {
          localStorage.removeItem("adminToken");
          localStorage.removeItem("adminData");
          navigate("/admin", { replace: true });
          return;
        }

        setError(
          err.response?.data?.message ||
          "Unable to load dashboard statistics."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [adminToken, navigate]);

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminData");
    navigate("/admin", { replace: true });
  };

  if (loading) {
    return (
      <div className="admin-loading">
        <div>
          <div className="admin-spinner" />
          <p>Loading administration dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-dashboard-page">
        <p className="admin-login-error">{error}</p>
        <button className="admin-logout-button" onClick={handleLogout}>
          Back to Login
        </button>
      </div>
    );
  }

  if (!stats) return null;

  const overviewCards = [
    { label: "Total Drivers", value: stats.totalDrivers, icon: "👥" },
    { label: "Online Drivers", value: stats.onlineDrivers, icon: "🟢" },
    { label: "Total Bookings", value: stats.totalRides, icon: "📋" },
    { label: "Completed Rides", value: stats.completedRides, icon: "✓" },
  ];

  const statusCards = [
    { label: "Available", value: stats.availableDrivers },
    { label: "Busy", value: stats.busyDrivers },
    { label: "Offline", value: stats.offlineDrivers },
    { label: "Cancelled Rides", value: stats.cancelledRides },
  ];

  return (
    <main className="admin-dashboard-page">
      <div className="admin-dashboard-container">
        <header className="admin-topbar">
          <div>
            <p className="admin-eyebrow">CAB BOOKING · ADMINISTRATION</p>
            <h1>Overview Dashboard</h1>
            <p className="admin-muted">
              Welcome back, {adminData.name || "Administrator"}
            </p>
          </div>

          <button
            className="admin-logout-button"
            onClick={handleLogout}
          >
            ↗ Logout
          </button>
        </header>

        <h2 className="admin-section-title">Platform Overview</h2>

        <section className="admin-stats-grid">
          {overviewCards.map((card) => (
            <article className="admin-stat-card" key={card.label}>
              <span className="admin-stat-icon">{card.icon}</span>
              <p className="admin-stat-label">{card.label}</p>
              <div className="admin-stat-value">
                {card.value ?? 0}
              </div>
            </article>
          ))}
        </section>

        <h2 className="admin-section-title">
          Registered Vehicles by Category
        </h2>

        <section className="admin-vehicle-grid">
          {stats.vehicleCounts?.map((vehicle) => (
            <article className="admin-vehicle-card" key={vehicle.type}>
              <div>
                <strong>
                  {vehicleIcons[vehicle.type]} {vehicle.type}
                </strong>
                <p className="admin-muted">Registered drivers</p>
              </div>
              <span className="admin-vehicle-count">
                {vehicle.count}
              </span>
            </article>
          ))}
        </section>

        <h2 className="admin-section-title">Driver & Ride Status</h2>

        <section className="admin-status-grid">
          {statusCards.map((item, index) => (
            <article className="admin-status-card" key={item.label}>
              <span className="admin-muted">
                {index === 0 && <span className="admin-status-dot" />}
                {item.label}
              </span>
              <strong>{item.value ?? 0}</strong>
            </article>
          ))}
        </section>

        <p className="admin-muted" style={{ marginTop: 30 }}>
          Statistics are retrieved from the connected database.
        </p>
      </div>
    </main>
  );
}
