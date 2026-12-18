import { useState } from "react";
import { driverApi } from "../services/api";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  cabType: "Sedan",
  vehicleModel: "",
  vehicleNumber: "",
};

export default function DriverAuthPage() {
  const { driverLogin } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = isRegister
        ? await driverApi.register(form)
        : await driverApi.login({
            email: form.email,
            password: form.password,
          });

      await driverLogin({
        token: response.data.token,
        driver: response.data.driver,
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to continue. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="app-shell">
      <section className="auth-card">
        <div className="auth-heading">
          <p className="eyebrow">CAB BOOKING PLATFORM</p>
          <h1>Driver Portal</h1>
          <p>
            {isRegister
              ? "Register your driver and vehicle details."
              : "Sign in to manage your rides."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {isRegister && (
            <>
              <label className="field">
                <span>Full Name</span>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                />
              </label>

              <label className="field">
                <span>Phone Number</span>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  required
                />
              </label>

              <label className="field">
                <span>Cab Type</span>
                <select
                  name="cabType"
                  value={form.cabType}
                  onChange={handleChange}
                >
                  <option value="Mini">Mini</option>
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="Auto">Auto</option>
                  <option value="Bike">Bike</option>
                  <option value="SheRide">SheRide</option>
                </select>
              </label>

              <label className="field">
                <span>Vehicle Model</span>
                <input
                  name="vehicleModel"
                  value={form.vehicleModel}
                  onChange={handleChange}
                  placeholder="e.g. Honda Amaze"
                  required
                />
              </label>

              <label className="field">
                <span>Vehicle Number</span>
                <input
                  name="vehicleNumber"
                  value={form.vehicleNumber}
                  onChange={handleChange}
                  placeholder="e.g. TN01AB1234"
                  required
                />
              </label>
            </>
          )}

          <label className="field">
            <span>Email Address</span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter email address"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter password"
              minLength={6}
              required
            />
          </label>

          {error && <p className="form-error">{error}</p>}

          <button
            type="submit"
            className="primary-button"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isRegister
                ? "Register as Driver"
                : "Driver Login"}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister
            ? "Already registered?"
            : "New driver?"}{" "}
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setIsRegister((current) => !current);
              setError("");
            }}
          >
            {isRegister ? "Login here" : "Register here"}
          </button>
        </p>
      </section>
    </main>
  );
}
