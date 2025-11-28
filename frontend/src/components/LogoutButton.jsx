import React from "react";
import { useNavigate } from "react-router-dom";

function LogoutButton() {
  const navigate = useNavigate();

  const handleLogout = () => {
    // 🔥 Remove authentication
    localStorage.removeItem("token");
    localStorage.removeItem("user_id");

    // 🔥 Remove dashboard state
    localStorage.removeItem("dashboard_state");

    // 🔥 Remove all reservation-related data
    localStorage.removeItem("active_reservation");
    localStorage.removeItem("reservation_history");
    localStorage.removeItem("last_reservation");
    localStorage.removeItem("reservations");

    // 🔥 Remove navigation/internal flags
    sessionStorage.removeItem("from_internal_nav");

    // OPTIONAL: If you want to fully clear everything
    // localStorage.clear();
    // sessionStorage.clear();

    // Redirect to login
    navigate("/login", { replace: true });
  };

  return (
    <button
      onClick={handleLogout}
      className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition"
    >
      Logout
    </button>
  );
}

export default LogoutButton;
