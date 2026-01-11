from pydantic import BaseModel
from typing import List, Optional

class SignalingMessage(BaseModel):
    type: str  # 'join', 'offer', 'answer', 'ice-candidate', 'leave'
    payload: dict
    target: Optional[str] = None  # Target user ID (for offer/answer/ice)
