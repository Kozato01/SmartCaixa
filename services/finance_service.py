from datetime import date
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database.models import (
    CashMovement,
    CashSource,
    CashType,
    Expense,
    Product,
    Sale,
    SaleItem,
    SaleStatus,
)
from services.common import datetime_bounds, to_money

ZERO = Decimal("0.00")


def create_expense(
    db: Session, description: str, amount, category: str | None = None
) -> Expense:
    amount = to_money(amount)
    if amount <= 0:
        raise ValueError("O valor da despesa deve ser maior que zero.")
    if not description.strip():
        raise ValueError("A despesa precisa de uma descrição.")

    expense = Expense(description=description.strip(), category=category, amount=amount)
    db.add(expense)
    db.flush()
    db.add(
        CashMovement(
            type=CashType.OUT,
            source=CashSource.EXPENSE,
            reference_id=expense.id,
            amount=amount,
            description=f"Despesa: {expense.description}",
        )
    )
    db.commit()
    db.refresh(expense)
    return expense


def list_expenses(
    db: Session, start: date | None = None, end: date | None = None
) -> list[Expense]:
    query = select(Expense).order_by(Expense.created_at.desc())
    start_dt, end_dt = datetime_bounds(start, end)
    if start_dt:
        query = query.where(Expense.created_at >= start_dt)
    if end_dt:
        query = query.where(Expense.created_at < end_dt)
    return list(db.scalars(query))


def set_initial_balance(db: Session, amount, replace: bool = False) -> CashMovement:
    amount = to_money(amount)
    if amount < 0:
        raise ValueError("Saldo inicial não pode ser negativo.")
    existing = db.scalar(
        select(CashMovement).where(CashMovement.source == CashSource.INITIAL)
    )
    if existing:
        if not replace:
            raise ValueError("Saldo inicial já foi definido.")
        existing.amount = amount
        db.commit()
        db.refresh(existing)
        return existing
    movement = CashMovement(
        type=CashType.IN,
        source=CashSource.INITIAL,
        amount=amount,
        description="Saldo inicial do caixa",
    )
    db.add(movement)
    db.commit()
    db.refresh(movement)
    return movement


def cash_balance(db: Session) -> dict:
    def _sum(*conditions) -> Decimal:
        value = db.scalar(select(func.sum(CashMovement.amount)).where(*conditions))
        return to_money(value or 0)

    initial = _sum(CashMovement.source == CashSource.INITIAL)
    total_in = _sum(
        CashMovement.type == CashType.IN, CashMovement.source != CashSource.INITIAL
    )
    total_out = _sum(CashMovement.type == CashType.OUT)
    return {
        "initial_balance": initial,
        "total_in": total_in,
        "total_out": total_out,
        "balance": to_money(initial + total_in - total_out),
    }


def revenue(db: Session, start: date | None = None, end: date | None = None) -> Decimal:
    query = select(func.sum(Sale.total)).where(Sale.status == SaleStatus.COMPLETED)
    start_dt, end_dt = datetime_bounds(start, end)
    if start_dt:
        query = query.where(Sale.created_at >= start_dt)
    if end_dt:
        query = query.where(Sale.created_at < end_dt)
    return to_money(db.scalar(query) or 0)


def profit_summary(
    db: Session, start: date | None = None, end: date | None = None
) -> dict:
    """Receita, custo (COGS), lucro bruto, despesas, lucro líquido e margem no período."""
    start_dt, end_dt = datetime_bounds(start, end)

    total_revenue = revenue(db, start, end)

    cogs_query = (
        select(func.sum(SaleItem.quantity * Product.cost_price))
        .join(Sale, SaleItem.sale_id == Sale.id)
        .join(Product, SaleItem.product_id == Product.id)
        .where(Sale.status == SaleStatus.COMPLETED)
    )
    if start_dt:
        cogs_query = cogs_query.where(Sale.created_at >= start_dt)
    if end_dt:
        cogs_query = cogs_query.where(Sale.created_at < end_dt)
    cogs = to_money(db.scalar(cogs_query) or 0)

    expenses_query = select(func.sum(Expense.amount))
    if start_dt:
        expenses_query = expenses_query.where(Expense.created_at >= start_dt)
    if end_dt:
        expenses_query = expenses_query.where(Expense.created_at < end_dt)
    total_expenses = to_money(db.scalar(expenses_query) or 0)

    gross_profit = to_money(total_revenue - cogs)
    net_profit = to_money(gross_profit - total_expenses)
    margin = (
        to_money(net_profit / total_revenue * 100) if total_revenue > 0 else ZERO
    )
    return {
        "revenue": total_revenue,
        "cogs": cogs,
        "gross_profit": gross_profit,
        "expenses": total_expenses,
        "net_profit": net_profit,
        "margin_percent": margin,
    }
