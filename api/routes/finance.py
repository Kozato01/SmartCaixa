from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from api.schemas import (
    CashBalanceOut,
    ExpenseCreate,
    ExpenseOut,
    FinanceSummaryOut,
    InitialBalanceIn,
)
from database.connection import get_db
from services import analytics_service, finance_service

router = APIRouter(tags=["Financeiro"])


@router.post("/expenses", response_model=ExpenseOut, status_code=201)
def create_expense(payload: ExpenseCreate, db: Session = Depends(get_db)):
    return finance_service.create_expense(
        db, payload.description, payload.amount, payload.category
    )


@router.get("/expenses", response_model=list[ExpenseOut])
def list_expenses(
    start: date | None = None, end: date | None = None, db: Session = Depends(get_db)
):
    return finance_service.list_expenses(db, start, end)


@router.get("/finance/summary", response_model=FinanceSummaryOut)
def finance_summary(
    start: date | None = None, end: date | None = None, db: Session = Depends(get_db)
):
    return finance_service.profit_summary(db, start, end)


@router.get("/finance/cash", response_model=CashBalanceOut)
def cash_balance(db: Session = Depends(get_db)):
    return finance_service.cash_balance(db)


@router.post("/finance/cash/initial", response_model=CashBalanceOut, status_code=201)
def set_initial_balance(payload: InitialBalanceIn, db: Session = Depends(get_db)):
    finance_service.set_initial_balance(db, payload.amount, replace=payload.replace)
    return finance_service.cash_balance(db)


@router.get("/analytics/top-products")
def top_products(
    start: date | None = None,
    end: date | None = None,
    limit: int = 5,
    db: Session = Depends(get_db),
):
    return analytics_service.top_selling_products(db, start, end, limit)


@router.get("/analytics/profit-by-product")
def profit_by_product(
    start: date | None = None,
    end: date | None = None,
    limit: int = 5,
    db: Session = Depends(get_db),
):
    return analytics_service.profit_by_product(db, start, end, limit)


@router.get("/analytics/stale-products")
def stale_products(days: int = 30, db: Session = Depends(get_db)):
    return analytics_service.stale_products(db, days)


@router.get("/analytics/summary")
def period_summary(
    start: date | None = None, end: date | None = None, db: Session = Depends(get_db)
):
    return analytics_service.period_summary(db, start, end)
