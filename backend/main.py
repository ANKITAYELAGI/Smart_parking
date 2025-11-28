# backend/main.py

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import logging

# Project imports
from core.database import connect_to_mongo, close_mongo
from routes.base_routes import router as base_router
from routes.parking_routes import router as parking_router
from routes.reservation_routes import router as reservation_router
from routes.sensor_routes import router as sensor_router
from routes.analytics_routes import router as analytics_router
from routes.optimization_routes import router as optimization_router
from auth.router import router as auth_router
from ws.manager import manager

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("smart_parking_main")

# --------------------------------------------------------
# Create App (Should happen BEFORE including routers)
# --------------------------------------------------------
app = FastAPI(
    title="Smart Parking System API",
    description="Smart Parking Backend",
    version="3.0.0",
)

# --------------------------------------------------------
# CORS Middleware
# --------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# NOW import cancel router (Safe!)
from routes.cancel_routes import router as cancel_router

# --------------------------------------------------------
# Routers (ORDER DOES NOT MATTER, but must be after app = FastAPI)
# --------------------------------------------------------
app.include_router(base_router)
app.include_router(parking_router)
app.include_router(reservation_router)
app.include_router(sensor_router)
app.include_router(analytics_router)
app.include_router(auth_router)
app.include_router(optimization_router)
app.include_router(cancel_router)       # <-- CORRECT POSITION

# --------------------------------------------------------
# WebSocket Handler
# --------------------------------------------------------
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        logger.info("🔌 WebSocket client disconnected")


# --------------------------------------------------------
# Startup
# --------------------------------------------------------
@app.on_event("startup")
async def startup_event():
    logger.info("🚀 Starting Smart Parking Backend...")
    await connect_to_mongo()
    logger.info("📦 Sample Data Loaded")
    logger.info("✅ Backend initialized successfully!")


# --------------------------------------------------------
# Shutdown
# --------------------------------------------------------
@app.on_event("shutdown")
async def shutdown_event():
    logger.info("🛑 Shutting down backend...")
    await close_mongo()
    logger.info("✅ MongoDB connection closed.")


# --------------------------------------------------------
# Run directly
# --------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
