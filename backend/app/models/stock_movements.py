from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    String, Integer, DateTime, CheckConstraint, ForeignKey, Index, func, DECIMAL
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

class StockMovement(Base):
    __tablename__ = "stock_movements"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_stock_movements_quantity_positive"),
        CheckConstraint("movement_type IN ('IN','OUT')", name="ck_stock_movements_type"),
        Index("ix_stock_movements_product_created_at", "product_id", "created_at"),
        Index("ix_stock_movements_user_created_at", "user_id", "created_at"),
        Index("ix_stock_movements_type_created_at", "movement_type", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    product_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("products.id", name="fk_stock_movements_product"),
        nullable=False,
        index=True,
    )

    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", name="fk_stock_movements_user"),
        nullable=False,
        index=True,
    )

    movement_type: Mapped[str] = mapped_column(String(3), nullable=False)
    quantity: Mapped[Decimal] = mapped_column(DECIMAL(18, 3), nullable=False)
    note: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=False), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=False),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    product: Mapped["Product"] = relationship(
        "Product", back_populates="stock_movements", lazy="selectin"
    )
    user: Mapped["User"] = relationship(
        "User", back_populates="stock_movements", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<StockMovement id={self.id} product_id={self.product_id} type={self.movement_type} qty={self.quantity} user_id={self.user_id}>"
