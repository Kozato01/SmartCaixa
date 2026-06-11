from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from api.schemas import MovementOut, ProductOut, StockAdjustIn, StockEntryIn
from database.connection import get_db
from services import inventory_service

router = APIRouter(prefix="/stock", tags=["Estoque"])


@router.get("", response_model=list[ProductOut])
def get_stock(db: Session = Depends(get_db)):
    return inventory_service.get_stock(db)


@router.get("/low", response_model=list[ProductOut])
def low_stock(db: Session = Depends(get_db)):
    return inventory_service.low_stock_report(db)


@router.get("/movements", response_model=list[MovementOut])
def list_movements(
    product_id: int | None = None, limit: int = 50, db: Session = Depends(get_db)
):
    return inventory_service.list_movements(db, product_id, limit)


@router.post("/entry", response_model=MovementOut, status_code=201)
def stock_entry(payload: StockEntryIn, db: Session = Depends(get_db)):
    return inventory_service.add_stock(
        db, payload.product_id, payload.quantity, payload.reason
    )


@router.post("/adjust", response_model=MovementOut, status_code=201)
def stock_adjust(payload: StockAdjustIn, db: Session = Depends(get_db)):
    return inventory_service.adjust_stock(
        db, payload.product_id, payload.new_quantity, payload.reason
    )
