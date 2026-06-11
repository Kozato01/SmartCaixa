import pandas as pd
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from database.models import CashMovement, Expense, Product, Sale

# BOM para o Excel pt-BR reconhecer UTF-8 (acentos)
BOM = "﻿"


def products_csv(db: Session) -> str:
    products = db.scalars(select(Product).order_by(Product.name))
    df = pd.DataFrame(
        [
            {
                "id": p.id,
                "nome": p.name,
                "sku": p.sku,
                "categoria": p.category,
                "preco_compra": float(p.cost_price),
                "preco_venda": float(p.sale_price),
                "estoque_atual": p.current_stock,
                "estoque_minimo": p.min_stock,
            }
            for p in products
        ]
    )
    return BOM + df.to_csv(index=False)


def sales_csv(db: Session) -> str:
    sales = db.scalars(
        select(Sale).options(selectinload(Sale.items)).order_by(Sale.created_at)
    )
    rows = []
    for sale in sales:
        for item in sale.items:
            rows.append(
                {
                    "venda_id": sale.id,
                    "data": sale.created_at,
                    "status": sale.status.value,
                    "produto_id": item.product_id,
                    "quantidade": item.quantity,
                    "preco_unitario": float(item.unit_price),
                    "subtotal": float(item.subtotal),
                    "total_venda": float(sale.total),
                }
            )
    return BOM + pd.DataFrame(rows).to_csv(index=False)


def expenses_csv(db: Session) -> str:
    expenses = db.scalars(select(Expense).order_by(Expense.created_at))
    df = pd.DataFrame(
        [
            {
                "id": e.id,
                "data": e.created_at,
                "descricao": e.description,
                "categoria": e.category,
                "valor": float(e.amount),
            }
            for e in expenses
        ]
    )
    return BOM + df.to_csv(index=False)


def cash_csv(db: Session) -> str:
    movements = db.scalars(select(CashMovement).order_by(CashMovement.created_at))
    df = pd.DataFrame(
        [
            {
                "id": m.id,
                "data": m.created_at,
                "tipo": m.type.value,
                "origem": m.source.value,
                "referencia": m.reference_id,
                "valor": float(m.amount),
                "descricao": m.description,
            }
            for m in movements
        ]
    )
    return BOM + df.to_csv(index=False)


EXPORTERS = {
    "products": products_csv,
    "sales": sales_csv,
    "expenses": expenses_csv,
    "cash": cash_csv,
}
