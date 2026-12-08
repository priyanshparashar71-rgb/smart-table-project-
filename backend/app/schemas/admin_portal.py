from typing import Optional
from pydantic import BaseModel, Field, field_validator


class KitchenStaffCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: str = Field(..., min_length=5, max_length=120)
    password: str = Field(..., min_length=6, max_length=100)
    phone: Optional[str] = Field(default="", max_length=20)
    shift: Optional[str] = Field(default="Full Day", max_length=40)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please enter a valid email address.")
        return cleaned


class KitchenStaffUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=80)
    phone: Optional[str] = Field(default=None, max_length=20)
    shift: Optional[str] = Field(default=None, max_length=40)
    isActive: Optional[bool] = None


class KitchenStaffPasswordReset(BaseModel):
    newPassword: str = Field(..., min_length=6, max_length=100)


class CustomerStatusUpdate(BaseModel):
    isActive: bool


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=60)
    description: Optional[str] = Field(default="", max_length=200)
    displayOrder: Optional[int] = Field(default=10, ge=1, le=999)


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=60)
    description: Optional[str] = Field(default=None, max_length=200)
    displayOrder: Optional[int] = Field(default=None, ge=1, le=999)
    isActive: Optional[bool] = None


class RestaurantSettingsUpdate(BaseModel):
    restaurantName: Optional[str] = Field(default=None, min_length=2, max_length=100)
    tagline: Optional[str] = Field(default=None, max_length=160)
    address: Optional[str] = Field(default=None, max_length=240)
    phone: Optional[str] = Field(default=None, max_length=30)
    email: Optional[str] = Field(default=None, max_length=120)
    openingHours: Optional[str] = Field(default=None, max_length=120)
    allowGuestOrdering: Optional[bool] = None
    deployedFrontendUrl: Optional[str] = Field(default=None, max_length=240)
