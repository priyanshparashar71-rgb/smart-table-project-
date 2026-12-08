from typing import Any, Optional, Union
from pydantic import BaseModel, Field, field_validator
from app.models.enums import ORDER_STATUSES


class OrderItemInput(BaseModel):
    menuItemId: Optional[str] = None
    menuItem: Optional[str] = None
    id_alias: Optional[str] = Field(default=None, alias="_id")
    quantity: int = Field(..., ge=1, le=50)

    model_config = {"populate_by_name": True}

    def resolved_item_id(self) -> str:
        return str(self.menuItemId or self.menuItem or self.id_alias or "").strip()


class OrderCreate(BaseModel):
    tableToken: Optional[str] = None
    tableId: Optional[Union[int, str]] = None
    tableNumber: Optional[Union[int, str]] = None
    customerName: Optional[str] = Field(default="Guest", max_length=80)
    customerNote: Optional[str] = Field(default="", max_length=300)
    items: list[OrderItemInput] = Field(..., min_length=1)

    def resolved_table_ref(self) -> Any:
        if self.tableToken is not None and str(self.tableToken).strip():
            return str(self.tableToken).strip()
        return self.tableId if self.tableId is not None else self.tableNumber


class OrderStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        if v not in ORDER_STATUSES:
            raise ValueError(f"Status must be one of: {', '.join(ORDER_STATUSES)}")
        return v
