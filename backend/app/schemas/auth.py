from typing import Optional
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, examples=["admin@smarttableqr.com"])
    password: str = Field(..., min_length=1, examples=["Admin@1234"])


class StaffUserOut(BaseModel):
    id: str
    name: str
    email: str
    role: str
    lastLogin: Optional[str] = None


class LoginResponse(BaseModel):
    success: bool = True
    message: str
    token: str
    user: StaffUserOut
