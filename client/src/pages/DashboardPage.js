import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { rideApi } from "../services/api";
import GoogleMapPicker from "../components/GoogleMapPicker";

const bookingDefaults = {
  pickup: "",
  dropoff: "",
  cabType: "Mini",
  bookedFor: "",
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatDuration = (duration) => {
  if (!duration) return "Unavailable";

  const totalMinutes = Math.ceil(
    Number.parseFloat(duration) / 60
  );

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) {
    return `${hours} hr ${minutes} min`;
  }

  return `${minutes} min`;
};

const formatStatus = (status) =>
  status.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());

export default function DashboardPage() {
  const { token, user, logout } = useAuth();
  const [bookingForm, setBookingForm] = useState(bookingDefaults);
  const [pickupLocation, setPickupLocation] = useState(null);
  const [dropoffLocation, setDropoffLocation] = useState(null);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [estimate, setEstimate] = useState(null);
  const [rides, setRides] = useState([]);
  const [loadingEstimate, setLoadingEstimate] = useState(false);
  const [submittingRide, setSubmittingRide] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  
const handleUseCurrentLocation = () => {
  setError("");
  setMessage("");

  if (!navigator.geolocation) {
    setError("Your browser does not support location access.");
    return;
  }

  setGettingLocation(true);

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;

      const location = {
        lat,
        lng,
        address: "Current Location",
      };

      setPickupLocation(location);
      setBookingForm((current) => ({
        ...current,
        pickup: location.address,
      }));

      setGettingLocation(false);
      setMessage("Current pickup location detected successfully.");

      if (window.google?.maps?.Geocoder) {
        const geocoder = new window.google.maps.Geocoder();

        geocoder.geocode(
          { location: { lat, lng } },
          (results, status) => {
            if (status === "OK" && results?.[0]) {
              const updatedLocation = {
                lat,
                lng,
                address: results[0].formatted_address,
              };

              setPickupLocation(updatedLocation);
              setBookingForm((current) => ({
                ...current,
                pickup: updatedLocation.address,
              }));
            } else {
              console.error("Pickup geocoding failed:", status);
            }
          }
        );
      }
    },
    (locationError) => {
      setGettingLocation(false);

      setError(
        locationError.code === 1
          ? "Please allow location permission in your browser."
          : "Unable to detect your location. Please try again."
      );
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    }
  );
};

  useEffect(() => {
    const loadRides = async () => {
      try {
        const response = await rideApi.getMine(token);
        setRides(response.data);
      } catch (requestError) {
        setError(
          requestError.response?.data?.message ||
          "Unable to load rides."
        );
      }
    };

    loadRides();

    const intervalId = setInterval(loadRides, 10000);

    return () => clearInterval(intervalId);
  }, [token]);

  const fetchRides = async () => {
    try {
      const response = await rideApi.getMine(token);
      setRides(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load rides.");
    }
  };

  const activeRide = useMemo(
    () => rides.find((ride) => !["completed", "cancelled"].includes(ride.status)),
    [rides]
  );

  const handleBookingChange = (event) => {
    setBookingForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleEstimate = async () => {
    if (
      typeof pickupLocation?.lat !== "number" ||
      typeof pickupLocation?.lng !== "number" ||
      typeof dropoffLocation?.lat !== "number" ||
      typeof dropoffLocation?.lng !== "number"
    ) {
      setError("Please select both pickup and drop-off locations from Google Maps suggestions.");
      return;
    }
    setLoadingEstimate(true);
    setError("");
    setMessage("");
    setEstimate(null);

  try {
    const response = await rideApi.estimate({
      pickup: pickupLocation,
      dropoff: dropoffLocation,
      cabType: bookingForm.cabType,
    });

    setEstimate(response.data);
  } catch (requestError) {
    setError(
      requestError.response?.data?.message || "Could not estimate fare."
    );
  } finally {
    setLoadingEstimate(false);
  }
};

  const handleBookingSubmit = async (event) => {
    if (
      typeof pickupLocation?.lat !== "number" ||
      typeof pickupLocation?.lng !== "number" ||
      typeof dropoffLocation?.lat !== "number" ||
      typeof dropoffLocation?.lng !== "number"
    ) {
      setError("Please select pickup and drop-off locations from Google Maps suggestions.");
      return;
    }
    event.preventDefault();
    setSubmittingRide(true);
    setError("");
    setMessage("");

  try {
    const response = await rideApi.book(
      {
        pickup: pickupLocation,
        dropoff: dropoffLocation,
        cabType: bookingForm.cabType,
        bookedFor: bookingForm.bookedFor || new Date().toISOString(),
      },
      token
    );

    setEstimate({
      estimatedFare: response.data.ride.estimatedFare,
      fareBreakdown: response.data.fareBreakdown,
      distanceKm: response.data.distanceKm,
      duration: response.data.duration,
    });

    setBookingForm(bookingDefaults);
    setPickupLocation(null);
    setDropoffLocation(null);
    setMessage("Ride booked and driver assigned.");
    await fetchRides();
  } catch (requestError) {
    setError(requestError.response?.data?.message || "Booking failed.");
  } finally {
    setSubmittingRide(false);
  }
};
 
  const cancelRide = async (rideId) => {
    try {
      await rideApi.updateStatus(rideId, { status: "cancelled" }, token);
      setMessage("Ride cancelled.");
      setError("");
      await fetchRides();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not cancel ride.");
    }
  };

  const deleteRide = async (rideId) => {
    try {
      await rideApi.remove(rideId, token);
      setMessage("Ride removed from history.");
      setError("");
      await fetchRides();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not delete ride.");
    }
  };

  return (
    <div className="app-shell page">
      <header className="topbar">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1>Hello, {user?.name || "Rider"}</h1>
          <p className="muted-text">
            Book a cab, estimate fares, track active rides, and review trip history.
          </p>
        </div>

        <div className="button-row">
          <button className="button-secondary" onClick={fetchRides} type="button">
            Refresh rides
          </button>
          <button className="button" onClick={logout} type="button">
            Logout
          </button>
        </div>
      </header>

      {error ? <div className="message error">{error}</div> : null}
      {message ? <div className="message success">{message}</div> : null}

      <div className="dashboard-grid">
        <section className="card">
          <p className="eyebrow">New Ride</p>
          <h2>Book your next cab</h2>

          <form className="stack" onSubmit={handleBookingSubmit}>
            <button type="button" className="button-secondary"
              onClick={handleUseCurrentLocation}
              disabled={gettingLocation}
            >
            {gettingLocation
              ? "Detecting location..."
              : "📍 Use Current Location"}
          </button>
            <GoogleMapPicker
              pickup={pickupLocation}
              dropoff={dropoffLocation}
              encodedPolyline={estimate?.encodedPolyline}
              onPickupChange={(location) => {
                setPickupLocation(location);
                setBookingForm((current) => ({
                  ...current,
                  pickup: location.address,
                }));
              }}
              onDropoffChange={(location) => {
              setDropoffLocation(location);
                setBookingForm((current) => ({
                  ...current,
                  dropoff: location.address,
                }));
              }}
            />

            <div className="field">
              <label htmlFor="cabType">Cab type</label>
              <select
                id="cabType"
                name="cabType"
                onChange={handleBookingChange}
                value={bookingForm.cabType}
              >
                <option value="Mini">Mini</option>
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="Auto">Auto</option>
                <option value="Bike">Bike</option>
                <option value="SheRide">SheRide</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="bookedFor">Schedule time</label>
              <input
                id="bookedFor"
                name="bookedFor"
                onChange={handleBookingChange}
                type="datetime-local"
                value={bookingForm.bookedFor}
              />
            </div>

            <div className="button-row">
              <button
                className="button-secondary"
                onClick={handleEstimate}
                disabled={loadingEstimate}
                type="button"
              >
                {loadingEstimate ? "Estimating..." : "Estimate Fare"}
              </button>
              <button className="button" disabled={submittingRide} type="submit">
                {submittingRide ? "Booking..." : "Book Cab"}
              </button>
            </div>
          </form>
        </section>

        <section className="card highlight">
          <p className="eyebrow">Fare Estimation</p>
          <h2>Price snapshot</h2>

          {estimate ? (
            <>
              <div className="fare-banner">
                <div>
                  <span className="muted-text">Estimated fare</span>
                  <strong>{formatCurrency(estimate.estimatedFare)}</strong>
                </div>
                <span className="badge">{estimate.cabType}</span>
              </div>

              <div className="ride-list">
                <div className="ride-item">
                  <div className="meta-row">
                    <span>Base fare</span>
                    <strong>{formatCurrency(estimate.fareBreakdown.baseFare)}</strong>
                  </div>
                  <div className="meta-row">
                    <span>Distance charge</span>
                    <strong>
                      {estimate.fareBreakdown.distanceKm} km x {formatCurrency(estimate.fareBreakdown.perKm)}
                    </strong>
                  </div>
                  <div className="meta-row">
                    <span>Estimated travel time</span>
                    <strong>{formatDuration(estimate.duration)}</strong>
                  </div>
                  <div className="meta-row">
                    <span>Surge multiplier</span>
                    <strong>{estimate.fareBreakdown.surgeMultiplier}x</strong>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="muted-text">
              Use the fare estimator to preview pricing before booking the ride.
            </p>
          )}
        </section>
      </div>

      <div className="dashboard-grid" style={{ marginTop: 20 }}>
        <section className="card">
          <p className="eyebrow">Live Tracking</p>
          <h2>Active ride</h2>

          {activeRide ? (
            <>
              <div className="ride-item">
                <div className="ride-item-top">
                  <div>
                    <strong>{activeRide.pickup.address}</strong>
                    <p className="muted-text">to {activeRide.dropoff.address}</p>
                  </div>
                  <span className={`badge ${activeRide.status}`}>
                    {formatStatus(activeRide.status)}
                  </span>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-bar"
                    style={{ width: `${activeRide.liveLocation?.progress || 0}%` }}
                  />
                </div>

                <p className="muted-text">{activeRide.liveLocation?.label}</p>

                <div className="ride-list">
                  <div className="meta-row">
                    <span>Driver</span>
                    <strong>{activeRide.driver?.name}</strong>
                  </div>
                  <div className="meta-row">
                    <span>Vehicle</span>
                    <strong>
                      {activeRide.driver?.vehicle} · {activeRide.driver?.plateNumber}
                    </strong>
                  </div>
                  <div className="meta-row">
                    <span>Contact</span>
                    <strong>{activeRide.driver?.phone}</strong>
                  </div>
                </div>
              </div>

              <div className="status-row">
                <button
                  className="button-secondary button-danger"
                  onClick={() => cancelRide(activeRide._id)}
                  type="button"
                >
                  Cancel ride
                </button>
              </div>
            </>
          ) : (
            <p className="muted-text">No active ride right now. Book one to start tracking.</p>
          )}
        </section>

        <section className="card">
          <p className="eyebrow">Ride History</p>
          <h2>Your trips</h2>

          <div className="ride-list">
            {rides.length ? (
              rides.map((ride) => (
                <article className="ride-item" key={ride._id}>
                  <div className="ride-item-top">
                    <div>
                      <strong>{ride.pickup.address}</strong>
                      <p className="muted-text">to {ride.dropoff.address}</p>
                    </div>
                    <span className={`badge ${ride.status}`}>{formatStatus(ride.status)}</span>
                  </div>

                  <div className="meta-row">
                    <span>{ride.cabType}</span>
                    <strong>{formatCurrency(ride.finalFare)}</strong>
                  </div>
                  <div className="meta-row">
                    <span>{ride.distanceKm} km</span>
                    <span>{new Date(ride.bookedFor).toLocaleString()}</span>
                  </div>

                  <div className="button-row">
                    {["completed", "cancelled"].includes(ride.status) ? (
                      <button
                        className="button-secondary button-danger"
                        onClick={() => deleteRide(ride._id)}
                        type="button"
                      >
                        Delete
                      </button>
                    ) : null}
                  </div>
                </article>
              ))
            ) : (
              <p className="muted-text">Your completed and upcoming rides will appear here.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
