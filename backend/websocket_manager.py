from fastapi import WebSocket
from typing import Dict, List, Set
import json
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("WebSocketManager")

class ConnectionManager:
    def __init__(self):
        # active_connections: room_id -> {user_id -> WebSocket}
        self.active_rooms: Dict[str, Dict[str, WebSocket]] = {}

    async def connect(self, websocket: WebSocket, room_id: str, user_id: str):
        await websocket.accept()
        if room_id not in self.active_rooms:
            self.active_rooms[room_id] = {}
        
        self.active_rooms[room_id][user_id] = websocket
        logger.info(f"User {user_id} connected to room {room_id}")

    def disconnect(self, room_id: str, user_id: str):
        if room_id in self.active_rooms:
            if user_id in self.active_rooms[room_id]:
                del self.active_rooms[room_id][user_id]
                logger.info(f"User {user_id} disconnected from room {room_id}")
            
            # Clean up empty rooms
            if not self.active_rooms[room_id]:
                del self.active_rooms[room_id]
                logger.info(f"Room {room_id} is empty and deleted")

    async def broadcast(self, message: dict, room_id: str, sender_id: str):
        """Broadcast message to all users in the room except the sender."""
        if room_id in self.active_rooms:
            for user_id, connection in self.active_rooms[room_id].items():
                if user_id != sender_id:
                    try:
                        await connection.send_text(json.dumps(message))
                    except Exception as e:
                        logger.error(f"Error broadcasting to {user_id}: {e}")

    async def send_personal_message(self, message: dict, room_id: str, target_id: str):
        """Send message to a specific user."""
        if room_id in self.active_rooms and target_id in self.active_rooms[room_id]:
            try:
                connection = self.active_rooms[room_id][target_id]
                await connection.send_text(json.dumps(message))
            except Exception as e:
                logger.error(f"Error sending to {target_id}: {e}")

manager = ConnectionManager()
