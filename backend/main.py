from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from .websocket_manager import manager
from .models import SignalingMessage
import json
import uuid

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development purposes
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def get():
    return {"message": "Google Meet Clone API is running"}

@app.post("/api/rooms")
async def create_room():
    room_id = str(uuid.uuid4())[:8]  # Short manageable room ID
    return {"room_id": room_id}

@app.get("/api/rooms/{room_id}/exists")
async def check_room(room_id: str):
    # In a real app, check DB. Here we check active memory or just allow any ID for demo if active
    # For this simple clone, we'll allow any room ID to be "valid" to join strictly for signaling context
    return {"exists": True, "active_users": len(manager.active_rooms.get(room_id, {}))}

@app.websocket("/ws/{room_id}/{user_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str, user_id: str):
    await manager.connect(websocket, room_id, user_id)
    
    # Notify others in room that a new user joined
    await manager.broadcast(
        {"type": "user-joined", "payload": {"userId": user_id}}, 
        room_id, 
        user_id
    )
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            # Forward signaling messages
            if message.get("target"):
                # Directed message (offer, answer, ice-candidate)
                await manager.send_personal_message(
                    {
                        "type": message["type"],
                        "payload": message["payload"],
                        "sender": user_id
                    },
                    room_id,
                    message["target"]
                )
            else:
                # Broadcast message (like chat or general updates)
                await manager.broadcast(
                    {
                        "type": message["type"],
                        "payload": message.get("payload"),
                        "sender": user_id
                    },
                    room_id,
                    user_id
                )
                
    except WebSocketDisconnect:
        manager.disconnect(room_id, user_id)
        await manager.broadcast(
            {"type": "user-left", "payload": {"userId": user_id}},
            room_id,
            user_id
        )
