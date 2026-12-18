
import { createContext, useContext, useEffect, useState } from "react";
import { authApi } from "../services/api";

const AuthContext = createContext(null);

const storageKey = "cab-booking-auth";
const driverStorageKey = "cab-booking-driver-auth";

export default function AuthProvider({ children }) {
  // Passenger session
  const [token, setToken] = useState("");
  const [user, setUser] = useState(null);

  // Driver session
  const [driverToken, setDriverToken] = useState("");
  const [driver, setDriver] = useState(null);

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    try {
      const savedSession = window.localStorage.getItem(storageKey);

      if (savedSession) {
        const parsedSession = JSON.parse(savedSession);

        if (parsedSession.token && parsedSession.user) {
          setToken(parsedSession.token);
          setUser(parsedSession.user);
        } else {
          window.localStorage.removeItem(storageKey);
        }
      }

      const savedDriverSession =
        window.localStorage.getItem(driverStorageKey);

      if (savedDriverSession) {
        const parsedDriverSession = JSON.parse(savedDriverSession);

        if (parsedDriverSession.token && parsedDriverSession.driver) {
          setDriverToken(parsedDriverSession.token);
          setDriver(parsedDriverSession.driver);
        } else {
          window.localStorage.removeItem(driverStorageKey);
        }
      }
    } catch (error) {
      console.error("Unable to restore login session:", error);
      window.localStorage.removeItem(storageKey);
      window.localStorage.removeItem(driverStorageKey);
    } finally {
      setIsReady(true);
    }
  }, []);

  // Passenger session functions
  const persistSession = (session) => {
    setToken(session.token);
    setUser(session.user);
    window.localStorage.setItem(storageKey, JSON.stringify(session));
  };

  const clearSession = () => {
    setToken("");
    setUser(null);
    window.localStorage.removeItem(storageKey);
  };

  const register = async (payload) => {
    const response = await authApi.register(payload);
    persistSession(response.data);
    return response.data;
  };

  const login = async (payload) => {
    const response = await authApi.login(payload);
    persistSession(response.data);
    return response.data;
  };

  // Driver session functions
  const persistDriverSession = (session) => {
    setDriverToken(session.token);
    setDriver(session.driver);

    window.localStorage.setItem(
      driverStorageKey,
      JSON.stringify(session)
    );
  };

  const driverLogin = async (session) => {
    persistDriverSession(session);
  };

  const driverLogout = () => {
    setDriverToken("");
    setDriver(null);
    window.localStorage.removeItem(driverStorageKey);
  };

  const value = {
    // Passenger
    token,
    user,
    register,
    login,
    logout: clearSession,

    // Driver
    driverToken,
    driver,
    driverLogin,
    driverLogout,

    // Common
    isReady,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
