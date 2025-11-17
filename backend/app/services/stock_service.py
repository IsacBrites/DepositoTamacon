from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from typing import List, Optional

from sqlalchemy import case, cast, DECIMAL, func, select
from sqlalchemy.orm import Session

from app.models.stock_movements import StockMovement
from app.models.products import Product
from app.schemas.stock import StockMovementIn, StockMovementOut, BalanceOut, ProductOut


@dataclass
class StockSnapshot:
    product_id: int
    product_name: str
    balance: Decimal


def _current_stock_stmt(product_id: int):
    """
    SUM(CASE WHEN IN THEN +qty WHEN OUT THEN -qty) AS current_stock
    """
    qty_expr = case(
        (StockMovement.movement_type == "IN", cast(StockMovement.quantity, DECIMAL(38, 6))),
        (StockMovement.movement_type == "OUT", -cast(StockMovement.quantity, DECIMAL(38, 6))),
        else_=0,
    )
    return (
        select(func.coalesce(func.sum(qty_expr), 0).label("current_stock"))
        .where(StockMovement.product_id == product_id)
    )


def _get_current_stock(db: Session, product_id: int) -> Decimal:
    row = db.execute(_current_stock_stmt(product_id)).one()
    return Decimal(row[0])


def create_movement(
    db: Session,
    payload: StockMovementIn,
    current_user_id: int,
) -> StockMovement:
    """
    Cria uma movimentação de estoque.
    - Verifica se o produto existe
    - Bloqueia saída (OUT) se o saldo atual for insuficiente
    """
    product = db.get(Product, payload.product_id)
    if not product:
        raise ValueError("product_not_found")

    if payload.movement_type == "OUT":
        current_stock = _get_current_stock(db, payload.product_id)
        if payload.quantity > current_stock:
            raise ValueError(f"insufficient_stock:{current_stock}")

    movement = StockMovement(
        product_id=payload.product_id,
        user_id=current_user_id,
        movement_type=payload.movement_type,
        quantity=payload.quantity,
        note=payload.note,
    )
    db.add(movement)
    db.commit()
    db.refresh(movement)
    return movement

def list_movements(
    db: Session,
    product_id: Optional[int],
    movement_type: Optional[str],
    skip: int,
    limit: int,
) -> List[StockMovement]:
    stmt = select(StockMovement).order_by(StockMovement.created_at.desc())
    if product_id:
        stmt = stmt.where(StockMovement.product_id == product_id)
    if movement_type:
        stmt = stmt.where(StockMovement.movement_type == movement_type)
    return db.execute(stmt.offset(skip).limit(limit)).scalars().all()

def get_product_balance(db: Session, product_id: int) -> BalanceOut:
    product = db.get(Product, product_id)
    if not product:
        raise ValueError("product_not_found")
    balance = _get_current_stock(db, product_id)
    return BalanceOut(product_id=product_id, product_name=product.name, balance=balance)

def get_summary(db: Session, limit: int) -> List[BalanceOut]:
    snapshot = get_stock_snapshot(db=db, limit=limit)
    return [
        BalanceOut(product_id=item.product_id, product_name=item.product_name, balance=item.balance)
        for item in snapshot
    ]


def get_stock_snapshot(db: Session, limit: int = 500) -> List[StockSnapshot]:
    qty_expr = case(
        (StockMovement.movement_type == "IN", cast(StockMovement.quantity, DECIMAL(38, 6))),
        (StockMovement.movement_type == "OUT", -cast(StockMovement.quantity, DECIMAL(38, 6))),
        else_=0,
    )

    stmt = (
        select(
            Product.id.label("product_id"),
            Product.name.label("product_name"),
            func.coalesce(func.sum(qty_expr), 0).label("current_stock"),
        )
        .select_from(Product)
        .join(StockMovement, StockMovement.product_id == Product.id, isouter=True)
        .group_by(Product.id, Product.name)
        .order_by(Product.id.asc())
        .limit(limit)
    )

    rows = db.execute(stmt).all()
    return [
        StockSnapshot(
            product_id=row.product_id,
            product_name=row.product_name,
            balance=Decimal(row.current_stock),
        )
        for row in rows
    ]


def search_products(db: Session, query: Optional[str], limit: int = 20) -> List[ProductOut]:
    stmt = select(Product).order_by(Product.name.asc()).limit(limit)
    if query:
        stmt = stmt.where(func.lower(Product.name).like(f"%{query.lower()}%"))
    products = db.execute(stmt).scalars().all()
    return [ProductOut(id=p.id, name=p.name) for p in products]
