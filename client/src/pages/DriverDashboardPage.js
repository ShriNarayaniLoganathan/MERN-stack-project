
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { driverApi } from "../services/api";

const formatStatus = (status = "") =>
  status.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

const nextStatus = {
  driver_assigned: "on_the_way",
  on_the_way: "in_progress",
  in_progress: "completed",
};

const statusLabels = {
  driver_assigned: "Start ride",
  on_the_way: "Start trip",
  in_progress: "Complete ride",
};

export default function DriverDashboardPage() {
  const { driver, driverToken, driverLogout } = useAuth();

  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingRide, setUpdatingRide] = useState("");
  const [tracking, setTracking] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadRides = useCallback(async () => {
    try {
      const response = await driverApi.getMyRides(driverToken);
      setRides(response.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load assigned rides.");
    } finally {
      setLoading(false);
    }
  }, [driverToken]);

  useEffect(() => {
    loadRides();
    const interval = window.setInterval(loadRides, 10000);

    return () => window.clearInterval(interval);
  }, [loadRides]);

  const updateRide = async (ride) => {
    const status = nextStatus[ride.status];
    if (!status) return;

    setUpdatingRide(ride._id);
    setError("");
    setMessage("");

    try {
      await driverApi.updateRideStatus(
        ride._id,
        { status },
        driverToken
      );

      setMessage(`Ride status updated: ${formatStatus(status)}.`);
      await loadRides();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update ride status.");
    } finally {
      setUpdatingRide("");
    }
  };

  const startLocationTracking = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      return;
    }

    setError("");
    setMessage("Requesting location permission...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await driverApi.updateLocation(
            {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            },
            driverToken
          );

          setTracking(true);
          setMessage("Current location sent successfully.");
        } catch (err) {
          setError(err.response?.data?.message || "Unable to send driver location.");
        }
      },
      (geoError) => {
        setTracking(false);
        setError(geoError.message || "Location permission was denied.");
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  return (
    <div className="app-shell page">
      <header className="topbar">
        <div>
          <p className="eyebrow">Driver Portal</p>
          <h1>Welcome, {driver?.name || "Driver"}</h1>
          <p className="muted-text">
            Manage your assigned rides and update trip progress.
          </p>
        </div>

        <div className="button-row">
          <button
            className="button-secondary"
            type="button"
            onClick={loadRides}
          >
            Refresh rides
          </button>
          <button
            className="button"
            type="button"
            onClick={driverLogout}
          >
            Logout
          </button>
        </div>
      </header>

      {error && <div className="message error">{error}</div>}
      {message && <div className="message success">{message}</div>}

      <div className="dashboard-grid">
        <section className="card driver-dashboard-card driver-profile-card">
          <p className="eyebrow">Driver Profile</p>
          <h2>{driver?.name}</h2>

          <div className="ride-list">
            <div className="meta-row">
              <span>Email</span>
              <strong>{driver?.email}</strong>
            </div>
            <div className="meta-row">
              <span>Phone</span>
              <strong>{driver?.phone}</strong>
            </div>
            <div className="meta-row">
              <span>Vehicle</span>
              <strong>{driver?.vehicleModel}</strong>
            </div>
            <div className="meta-row">
              <span>Registration</span>
              <strong>{driver?.vehicleNumber}</strong>
            </div>
            <div className="meta-row">
              <span>Cab type</span>
              <strong>{driver?.cabType}</strong>
            </div>
          </div>

          <div className="status-row">
            <span className={`badge ${tracking ? "success" : ""}`}>
              {tracking ? "Location sent" : "Location not sent"}
            </span>
            <button
              className="button"
              type="button"
              onClick={startLocationTracking}
            >
              Share current location
            </button>
          </div>

          <p className="muted-text">
            Location is sent once when you press the button. Browser permission is required.
          </p>
        </section>

        <section className="card highlight driver-dashboard-card driver-overview-card">
          <p className="eyebrow">Ride Overview</p>
          <h2>{rides.length} Active Ride(s)</h2>
          <p className="muted-text">
            Assigned rides refresh automatically every 10 seconds while this page is open.
          </p>
        </section>
      </div>

      <section className="card" style={{ marginTop: 20 }}>
        <p className="eyebrow">Your Trips</p>
        <h2>Assigned Rides</h2>

        {loading ? (
          <p className="muted-text">Loading assigned rides...</p>
        ) : rides.length === 0 ? (
          <p className="muted-text">
            No active rides assigned. New bookings will appear here.
          </p>
        ) : (
          <div className="ride-list">
            {rides.map((ride) => (
              <article className="ride-item driver-ride-card" key={ride._id}>
                <div className="ride-item-top">
                  <div>
                    <strong>{ride.pickup?.address}</strong>
                    <p className="muted-text">
                      To: {ride.dropoff?.address}
                    </p>
                  </div>
                  <span className={`badge ${ride.status}`}>
                    {formatStatus(ride.status)}
                  </span>
                </div>

                <div className="meta-row">
                  <span>Passenger</span>
                  <strong>{ride.user?.name || "Passenger"}</strong>
                </div>

                <div className="meta-row">
                  <span>Cab type</span>
                  <strong>{ride.cabType}</strong>
                </div>

                <div className="meta-row">
                  <span>Distance</span>
                  <strong>{ride.distanceKm} km</strong>
                </div>

                <div className="meta-row">
                  <span>Fare</span>
                  <strong>₹{ride.finalFare}</strong>
                </div>

                {nextStatus[ride.status] && (
                  <button
                    className="button driver-ride-action"
                    type="button"
                    disabled={updatingRide === ride._id}
                    onClick={() => updateRide(ride)}
                  >
                    {updatingRide === ride._id
                      ? "Updating..."
                      : statusLabels[ride.status]}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
