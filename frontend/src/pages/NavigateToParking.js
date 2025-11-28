import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";

export default function NavigateToParking() {
  const mapRef = useRef(null);
  const [reservation, setReservation] = useState(null);

  // 🔥 Always load reservation here (NOT conditionally)
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("last_reservation"));
    setReservation(saved);
  }, []);

  // 🔥 Initialize the map ONLY once
  useEffect(() => {
    if (!reservation) return; // wait until it loads

    const { lot_lat, lot_lng } = reservation;

    if (!lot_lat || !lot_lng) {
      console.error("Missing parking coordinates");
      return;
    }

    if (mapRef.current) {
      mapRef.current.remove(); // prevent initialization error
    }

    mapRef.current = L.map("map").setView([lot_lat, lot_lng], 15);

    // Add free OpenStreetMap layer
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(mapRef.current);

    // Marker at destination
    L.marker([lot_lat, lot_lng])
      .addTo(mapRef.current)
      .bindPopup(reservation.lot_name || "Parking Spot")
      .openPopup();

  }, [reservation]);

  return (
    <div style={{ height: "100vh", width: "100vw" }}>
      {!reservation && (
        <div style={{ textAlign: "center", marginTop: 50 }}>
          Loading reservation location...
        </div>
      )}

      <div
        id="map"
        style={{
          height: "100%",
          width: "100%",
          display: reservation ? "block" : "none",
        }}
      ></div>
    </div>
  );
}
