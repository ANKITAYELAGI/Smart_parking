import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // -------------------------
  // CHECK AUTH STATE ON LOAD
  // -------------------------
  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem("token");

      // 🔥 If user was logged out intentionally, DO NOT auto-login
      if (sessionStorage.getItem("logged_out") === "true") {
        setUser(null);
        setLoading(false);
        return;
      }

      if (token) {
        // Restore mock user if token exists
        setUser({
          id: "user_001",
          name: "John Doe",
          email: "john@example.com",
          role: "user",
        });
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  // -------------------------
  // LOGIN FUNCTION
  // -------------------------
  const login = async (email, password) => {
    try {
      if (email === "admin@parking.com" && password === "admin123") {
        const userData = {
          id: "admin_001",
          name: "Admin User",
          email,
          role: "admin",
        };
        setUser(userData);
        localStorage.setItem("token", "mock_token");
        sessionStorage.removeItem("logged_out");
        return { success: true };
      } else if (email === "user@parking.com" && password === "user123") {
        const userData = {
          id: "user_001",
          name: "John Doe",
          email,
          role: "user",
        };
        setUser(userData);
        localStorage.setItem("token", "mock_token");
        sessionStorage.removeItem("logged_out");
        return { success: true };
      } else {
        return { success: false, error: "Invalid credentials" };
      }
    } catch (error) {
      return { success: false, error: "Login failed" };
    }
  };

  // -------------------------
  // LOGOUT FUNCTION (FULL FIX)
  // -------------------------
  const logout = () => {
    setUser(null);

    // Remove token
    localStorage.removeItem("token");

    // Mark user intentionally logged out to prevent auto-login
    sessionStorage.setItem("logged_out", "true");

    // Clear other app data
    localStorage.removeItem("reservations");
    localStorage.removeItem("reservation_history");
    localStorage.removeItem("selectedLot");
    localStorage.removeItem("destination");
    localStorage.removeItem("currentLocation");
    localStorage.removeItem("dashboard_state");

    // Redirect to login
    window.location.href = "/login";
  };

  const value = {
    user,
    login,
    logout,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
