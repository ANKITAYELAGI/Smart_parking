import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { MapPin, Clock, CreditCard } from "lucide-react";

const ReservationDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // ✅ Read last reservation details safely
  const reservation = JSON.parse(localStorage.getItem("last_reservation") || "{}");

  return (
   <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
  <div className="card max-w-md w-full p-6 shadow-lg bg-white rounded-xl">
    
    {/* Back Button */}
    <button
      onClick={() => {
        sessionStorage.setItem("from_internal_nav", "true");
        navigate(-1);
      }}
      className="flex items-center text-blue-600 mb-4 hover:underline"
    >
      ← Back to Dashboard
    </button>

    <h2 className="text-2xl font-bold mb-4 text-gray-900">
      Reservation Details
    </h2>

    <div className="space-y-3 text-gray-700">
      <p>
        <MapPin className="inline h-4 w-4 mr-1" /> 
        <strong>Lot:</strong> {reservation.lot_name}
      </p>

      <p>
        <Clock className="inline h-4 w-4 mr-1" /> 
        <strong>Slot:</strong> {reservation.slot_id}
      </p>

      <p>
        <CreditCard className="inline h-4 w-4 mr-1" /> 
        <strong>Cost:</strong> ₹{(reservation.cost || 30).toFixed(2)}
      </p>

      <p>
        <strong>Status:</strong> {reservation.status}
      </p>

      <div className="mt-4 border-t pt-3 text-sm text-gray-500">
        Reservation ID: {id}
      </div>
    </div>

    {/* 🚨 Cancel Reservation Button */}
<button
  type="button"
  onClick={async () => {
    // quick guard + logs
    console.log("Cancel button clicked. id:", id);
    const token = localStorage.getItem("access_token");
    const base = "http://127.0.0.1:8000";
    const cancelUrl = `${base}/api/reservation/cancel/${id}`;
    const docsUrl = `${base}/docs`;

    try {
      console.log("STEP 1: testing backend reachability (GET /docs) ->", docsUrl);
      // quick check if backend is reachable from browser
      const docsResp = await fetch(docsUrl, { method: "GET", mode: "cors" });
      console.log("/docs response status:", docsResp.status);
    } catch (e) {
      console.error("STEP 1: /docs fetch failed:", e);
      alert("Backend /docs unreachable from browser: " + (e.message || e));
      return;
    }

    // confirmation
    if (!window.confirm("Cancel reservation?")) {
      console.log("User cancelled confirmation.");
      return;
    }

    // AbortController for timeout visibility
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
    }, 8000); // 8s timeout

    try {
      console.log("STEP 2: calling cancel endpoint:", cancelUrl);
      const res = await fetch(cancelUrl, {
        method: "POST",
        mode: "cors",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
      });
      clearTimeout(timeout);
      console.log("Cancel response object:", res);
      if (!res.ok) {
        let body;
        try { body = await res.json(); } catch (err) { body = await res.text().catch(()=>"<no-body>"); }
        console.error("Cancel failed status:", res.status, "body:", body);
        alert("Cancel failed: " + (body?.detail || body || res.status));
        return;
      }
      const data = await res.json().catch(()=>({}));
      console.log("Cancel success body:", data);
      alert("Cancelled successfully");
      navigate("/dashboard");
    } catch (err) {
      clearTimeout(timeout);
      console.error("STEP 2: fetch threw:", err);
      // More detailed messaging depending on error shape
      if (err.name === "AbortError") {
        alert("Request timed out (aborted).");
      } else {
        alert("Error: " + (err.message || String(err)));
      }
    }
  }}
  className="mt-6 w-full bg-red-600 text-white py-2 rounded-lg"
>
  Cancel Reservation (diagnostic)
</button>

{/* 🚗 Get Directions Button */}
<button
  type="button"
  onClick={() => {
    if (!reservation.lot_lat || !reservation.lot_lng) {
      alert("Parking location missing!");
      return;
    }

    const googleMapsUrl = 
      `https://www.google.com/maps/dir/?api=1&destination=${reservation.lot_lat},${reservation.lot_lng}`;

    window.open(googleMapsUrl, "_blank");
  }}
  className="mt-4 w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
>
  Get Directions 🚗
</button>

  </div>
</div>
  );
};

export default ReservationDetails;
