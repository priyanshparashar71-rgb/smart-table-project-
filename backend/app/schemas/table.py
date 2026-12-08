from typing import Optional
from pydantic import BaseModel, Field, field_validator
from app.models.enums import TABLE_STATUSES


class TableCreate(BaseModel):
    tableNumber: int = Field(..., ge=1, examples=[1])
    name: Optional[str] = Field(default=None, max_length=60)
    capacity: int = Field(default=4, ge=1, le=30)
    location: str = Field(default="Main Hall", max_length=60)
    status: str = Field(default="Available")
    isActive: bool = Field(default=True)
    frontendUrl: Optional[str] = None

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        if v not in TABLE_STATUSES:
            raise ValueError(f"Status must be one of: {', '.join(TABLE_STATUSES)}")
        return v


class TableUpdate(BaseModel):
    tableNumber: Optional[int] = Field(default=None, ge=1)
    name: Optional[str] = Field(default=None, max_length=60)
    capacity: Optional[int] = Field(default=None, ge=1, le=30)
    location: Optional[str] = Field(default=None, max_length=60)
    status: Optional[str] = None
    isActive: Optional[bool] = None
    regenerateQr: Optional[bool] = False
    frontendUrl: Optional[str] = None

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in TABLE_STATUSES:
            raise ValueError(f"Status must be one of: {', '.join(TABLE_STATUSES)}")
        return v
