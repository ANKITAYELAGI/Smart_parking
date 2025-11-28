# backend/routes/cancel_routes.py
from fastapi import APIRouter, HTTPException
from datetime import datetime
import json
import logging
import inspect
import traceback

from core import database
from services import crpark_service
from ws.manager import manager as ws_manager

logger = logging.getLogger("smart_parking")
router = APIRouter()

crpark_manager = crpark_service.CRParkManagerSimple()


@router.post("/api/reservation/cancel/{reservation_id}", tags=["reservation"])
async def cancel_reservation(reservation_id: str):
    """
    Cancel a reservation and update its status in DB.
    Defensive: uses explicit "is None" checks (motor DB objects are not truthy).
    """
    try:
        logger.info("Cancel endpoint called for reservation_id=%s", reservation_id)

        # IMPORTANT: motor's Database object is NOT truthy. Use "is None" checks.
        db = database.db
        if db is None:
            logger.error("Database object is None in cancel_reservation")
            raise HTTPException(status_code=500, detail="Database not available")

        # Fetch reservation
        reservation = await db.reservations.find_one({"reservation_id": reservation_id})
        if not reservation:
            logger.info("Reservation not found: %s", reservation_id)
            raise HTTPException(status_code=404, detail="Reservation not found")

        logger.debug("Found reservation: %s", json.dumps({
            "reservation_id": reservation.get("reservation_id"),
            "lot_id": reservation.get("lot_id"),
            "result": reservation.get("result")
        }, default=str))

        # Perform update (support async or sync update_one)
        update_fn = db.reservations.update_one
        update_payload = {"$set": {"status": "cancelled", "cancelled_at": datetime.utcnow()}}
        if inspect.iscoroutinefunction(update_fn):
            await update_fn({"reservation_id": reservation_id}, update_payload)
        else:
            update_fn({"reservation_id": reservation_id}, update_payload)

        logger.info("Reservation %s marked cancelled in DB", reservation_id)

        # Free slot if accepted (best-effort)
        try:
            result = reservation.get("result", {}) or {}
            lot_id = reservation.get("lot_id")
            if result.get("accepted"):
                release_fn = getattr(crpark_manager, "release_slot", None)
                if release_fn:
                    if inspect.iscoroutinefunction(release_fn):
                        await release_fn(lot_id)
                    else:
                        release_fn(lot_id)
                    logger.info("Released slot for lot %s", lot_id)
        except Exception:
            logger.exception("Warning: failed to release slot for reservation %s", reservation_id)

        # WebSocket broadcast (best-effort)
        try:
            payload = {
                "type": "reservation_cancelled",
                "reservation_id": reservation_id,
                "lot_id": reservation.get("lot_id"),
                "timestamp": datetime.utcnow().isoformat()
            }
            await ws_manager.broadcast(json.dumps(payload))
            logger.info("Broadcasted reservation_cancelled for %s", reservation_id)
        except Exception:
            logger.exception("Websocket broadcast failed for cancellation %s", reservation_id)

        return {"success": True, "message": "Reservation cancelled successfully", "reservation_id": reservation_id}

    except HTTPException:
        # re-raise known responses unchanged
        raise
    except Exception as exc:
        tb = traceback.format_exc()
        logger.error("Unhandled error in cancel_reservation for %s: %s\n%s", reservation_id, exc, tb)
        raise HTTPException(status_code=500, detail=f"Internal server error while cancelling reservation ({str(exc)})")
