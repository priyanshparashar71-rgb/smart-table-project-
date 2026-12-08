from typing import Optional
from pydantic import BaseModel, Field, field_validator
from app.models.enums import MENU_CATEGORIES


class MenuItemJsonUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, min_length=1, max_length=500)
    price: Optional[float] = Field(default=None, ge=0)
    category: Optional[str] = None
    image: Optional[str] = None
    isVegetarian: Optional[bool] = None
    prepTimeMinutes: Optional[int] = Field(default=None, ge=1, le=180)
    available: Optional[bool] = None

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in MENU_CATEGORIES:
            raise ValueError(f"Category must be one of: {', '.join(MENU_CATEGORIES)}")
        return v
