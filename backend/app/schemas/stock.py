from __future__ import annotations
from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict, field_validator

class StockMovementIn(BaseModel):
    product_id: int = Field(..., gt=0)
    movement_type: str = Field(..., description="IN = entrada | OUT = saída")
    quantity: Decimal = Field(..., gt=0, description="quantidade > 0")
    note: Optional[str] = Field(None, max_length=500)

    @field_validator("movement_type")
    @classmethod
    def validate_type(cls, v: str) -> str:
        v = v.upper().strip()
        if v not in ("IN", "OUT"):
            raise ValueError("movement_type must be 'IN' or 'OUT'")
        return v

class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class MovementUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class StockMovementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    movement_type: str
    quantity: Decimal
    note: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    user: MovementUserOut
    product: Optional[ProductOut] = None


class BalanceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    product_id: int
    product_name: Optional[str] = None
    balance: Decimal
