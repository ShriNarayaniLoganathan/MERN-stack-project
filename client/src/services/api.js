
import axios from "axios";

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const authApi = {
  register: (payload) => api.post("/api/auth/register", payload),
  login: (payload) => api.post("/api/auth/login", payload),
};

export const rideApi = {
  estimate: (payload) => api.post("/api/rides/estimate", payload),

  book: (payload, token) =>
    api.post("/api/rides/book", payload, {
      headers: { Authorization: `Bearer ${token}` },
    }),

  getMine: (token) =>
    api.get("/api/rides/my-rides", {
      headers: { Authorization: `Bearer ${token}` },
    }),

  updateStatus: (id, payload, token) =>
    api.put(`/api/rides/${id}/status`, payload, {
      headers: { Authorization: `Bearer ${token}` },
    }),

  remove: (id, token) =>
    api.delete(`/api/rides/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export const driverApi = {
  register: (payload) => api.post("/api/drivers/register", payload),

  login: (payload) => api.post("/api/drivers/login", payload),

  getMyRides: (token) =>
    api.get("/api/drivers/my-rides", {
      headers: { Authorization: `Bearer ${token}` },
    }),

  updateLocation: (payload, token) =>
    api.put("/api/drivers/location", payload, {
      headers: { Authorization: `Bearer ${token}` },
    }),

  updateRideStatus: (id, payload, token) =>
    api.put(`/api/drivers/my-rides/${id}/status`, payload, {
      headers: { Authorization: `Bearer ${token}` },
    }),
 };
 export const adminApi = {
  login: (payload) => api.post("/api/admin/login", payload),

  getDashboard: (token) =>
    api.get("/api/admin/dashboard", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),
};

export default api;