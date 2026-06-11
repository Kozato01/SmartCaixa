from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from api.schemas import SaleCreate, SaleOut
from database.connection import get_db
from database.models import SaleStatus
from services import sales_service

router = APIRouter(prefix="/sales", tags=["Vendas"])


@router.post("", response_model=SaleOut, status_code=201)
def create_sale(payload: SaleCreate, db: Session = Depends(get_db)):
    items = [item.model_dump(exclude_none=True) for item in payload.items]
    return sales_service.create_sale(db, items)


@router.get("", response_model=list[SaleOut])
def list_sales(
    start: date | None = None,
    end: date | None = None,
    status: SaleStatus | None = None,
    db: Session = Depends(get_db),
):
    return sales_service.list_sales(db, start, end, status)


@router.get("/{sale_id}", response_model=SaleOut)
def get_sale(sale_id: int, db: Session = Depends(get_db)):
    return sales_service.get_sale(db, sale_id)


@router.post("/{sale_id}/cancel", response_model=SaleOut)
def cancel_sale(sale_id: int, db: Session = Depends(get_db)):
    return sales_service.cancel_sale(db, sale_id)
