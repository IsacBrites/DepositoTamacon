from __future__ import annotations

from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.dependencies import get_db, get_current_active_user
from app.schemas.stock import StockMovementIn, StockMovementOut, BalanceOut, ProductOut
from app.services import stock_service
from app.models.users import User

router = APIRouter(prefix="/stock", tags=["stock"])

@router.post(
    "/movements",
    response_model=StockMovementOut,
    status_code=status.HTTP_201_CREATED,
    summary="Cria uma movimentação de estoque (IN/OUT)",
)
def create_movement_endpoint(
    payload: StockMovementIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    try:
        movement = stock_service.create_movement(
            db=db, payload=payload, current_user_id=current_user.id
        )
        return movement
    except ValueError as e:
        msg = str(e)
        if msg == "product_not_found":
            raise HTTPException(status_code=404, detail="Produto não encontrado")
        if msg.startswith("insufficient_stock:"):
            _, saldo = msg.split(":", 1)
            raise HTTPException(
                status_code=400, detail=f"Estoque insuficiente: saldo atual {saldo}"
            )
        raise

@router.get(
    "/movements",
    response_model=List[StockMovementOut],
    summary="Lista movimentações de estoque (paginado)",
)
def list_movements_endpoint(
    db: Session = Depends(get_db),
    product_id: Optional[int] = Query(None, gt=0),
    movement_type: Optional[str] = Query(None, pattern="^(IN|OUT)$"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, gt=0, le=200),
):
    return stock_service.list_movements(
        db=db,
        product_id=product_id,
        movement_type=movement_type,
        skip=skip,
        limit=limit,
    )

@router.get(
    "/{product_id}/balance",
    response_model=BalanceOut,
    summary="Consulta saldo atual de um produto",
)
def get_product_balance_endpoint(
    product_id: int,
    db: Session = Depends(get_db),
):
    try:
        return stock_service.get_product_balance(db=db, product_id=product_id)
    except ValueError as e:
        if str(e) == "product_not_found":
            raise HTTPException(status_code=404, detail="Produto não encontrado")
        raise

@router.get(
    "/summary",
    response_model=List[BalanceOut],
    summary="Resumo de saldos por produto",
)
def get_summary_endpoint(
    db: Session = Depends(get_db),
    limit: int = Query(500, gt=0, le=5000),
):
    return stock_service.get_summary(db=db, limit=limit)


@router.get(
    "/products",
    response_model=List[ProductOut],
    summary="Lista produtos para auto-completar",
)
def list_products_endpoint(
    q: Optional[str] = Query(None, description="Filtro por nome (LIKE)"),
    limit: int = Query(20, gt=0, le=100),
    db: Session = Depends(get_db),
):
    return stock_service.search_products(db=db, query=q, limit=limit)
