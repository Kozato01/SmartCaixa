from datetime import date, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database.models import Product, Sale, SaleItem, SaleStatus
from services.common import datetime_bounds, to_money
from services.finance_service import profit_summary


def _sale_items_query(start: date | None, end: date | None):
    query = (
        select(
            Product.id,
            Product.name,
            Product.sku,
            func.sum(SaleItem.quantity).label("quantity_sold"),
            func.sum(SaleItem.subtotal).label("revenue"),
            func.sum(
                SaleItem.quantity * (SaleItem.unit_price - Product.cost_price)
            ).label("profit"),
        )
        .join(Sale, SaleItem.sale_id == Sale.id)
        .join(Product, SaleItem.product_id == Product.id)
        .where(Sale.status == SaleStatus.COMPLETED)
        .group_by(Product.id, Product.name, Product.sku)
    )
    start_dt, end_dt = datetime_bounds(start, end)
    if start_dt:
        query = query.where(Sale.created_at >= start_dt)
    if end_dt:
        query = query.where(Sale.created_at < end_dt)
    return query


def _rows_to_dicts(rows) -> list[dict]:
    return [
        {
            "product_id": row.id,
            "name": row.name,
            "sku": row.sku,
            "quantity_sold": int(row.quantity_sold or 0),
            "revenue": to_money(row.revenue or 0),
            "profit": to_money(row.profit or 0),
        }
        for row in rows
    ]


def top_selling_products(
    db: Session,
    start: date | None = None,
    end: date | None = None,
    limit: int = 5,
) -> list[dict]:
    query = _sale_items_query(start, end).order_by(
        func.sum(SaleItem.quantity).desc()
    ).limit(limit)
    return _rows_to_dicts(db.execute(query))


def profit_by_product(
    db: Session,
    start: date | None = None,
    end: date | None = None,
    limit: int = 5,
) -> list[dict]:
    query = _sale_items_query(start, end).order_by(
        func.sum(
            SaleItem.quantity * (SaleItem.unit_price - Product.cost_price)
        ).desc()
    ).limit(limit)
    return _rows_to_dicts(db.execute(query))


def stale_products(db: Session, days: int = 30) -> list[dict]:
    """Produtos sem nenhuma venda concluída nos últimos `days` dias."""
    cutoff = datetime.now() - timedelta(days=days)
    sold_ids = (
        select(SaleItem.product_id)
        .join(Sale, SaleItem.sale_id == Sale.id)
        .where(Sale.status == SaleStatus.COMPLETED, Sale.created_at >= cutoff)
    )
    products = db.scalars(
        select(Product).where(Product.id.not_in(sold_ids)).order_by(Product.name)
    )
    return [
        {
            "product_id": p.id,
            "name": p.name,
            "sku": p.sku,
            "current_stock": p.current_stock,
        }
        for p in products
    ]


def period_summary(
    db: Session, start: date | None = None, end: date | None = None
) -> dict:
    finance = profit_summary(db, start, end)
    sales_query = select(func.count(Sale.id)).where(Sale.status == SaleStatus.COMPLETED)
    start_dt, end_dt = datetime_bounds(start, end)
    if start_dt:
        sales_query = sales_query.where(Sale.created_at >= start_dt)
    if end_dt:
        sales_query = sales_query.where(Sale.created_at < end_dt)
    return {
        **finance,
        "sales_count": db.scalar(sales_query) or 0,
        "top_products": top_selling_products(db, start, end, limit=5),
    }
