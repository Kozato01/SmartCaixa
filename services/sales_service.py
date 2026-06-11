from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from database.models import (
    CashMovement,
    CashSource,
    CashType,
    MovementType,
    Product,
    Sale,
    SaleItem,
    SaleStatus,
)
from services.common import NotFoundError, datetime_bounds, to_money
from services.inventory_service import apply_movement
from services.product_service import get_product, get_product_by_sku


def _resolve_product(db: Session, item: dict) -> Product:
    if item.get("product_id"):
        return get_product(db, int(item["product_id"]))
    if item.get("sku"):
        return get_product_by_sku(db, str(item["sku"]))
    raise ValueError("Cada item da venda precisa de 'product_id' ou 'sku'.")


def create_sale(db: Session, items: list[dict]) -> Sale:
    """Registra uma venda: cria Sale + itens, baixa estoque e lança entrada no caixa.

    Cada item: {"product_id": int | "sku": str, "quantity": int, "unit_price": opcional}
    """
    if not items:
        raise ValueError("A venda precisa de pelo menos um item.")

    sale = Sale(total=Decimal("0.00"))
    db.add(sale)
    db.flush()

    total = Decimal("0.00")
    for item in items:
        product = _resolve_product(db, item)
        quantity = int(item.get("quantity", 0))
        if quantity <= 0:
            raise ValueError(f"Quantidade inválida para '{product.name}'.")
        unit_price = to_money(item.get("unit_price") or product.sale_price)
        subtotal = to_money(unit_price * quantity)

        apply_movement(
            db, product, MovementType.EXIT, quantity, reason=f"Venda #{sale.id}"
        )
        db.add(
            SaleItem(
                sale_id=sale.id,
                product_id=product.id,
                quantity=quantity,
                unit_price=unit_price,
                subtotal=subtotal,
            )
        )
        total += subtotal

    sale.total = total
    db.add(
        CashMovement(
            type=CashType.IN,
            source=CashSource.SALE,
            reference_id=sale.id,
            amount=total,
            description=f"Venda #{sale.id}",
        )
    )
    db.commit()
    db.refresh(sale)
    return sale


def get_sale(db: Session, sale_id: int) -> Sale:
    sale = db.scalar(
        select(Sale).where(Sale.id == sale_id).options(selectinload(Sale.items))
    )
    if not sale:
        raise NotFoundError(f"Venda {sale_id} não encontrada.")
    return sale


def list_sales(
    db: Session,
    start: date | None = None,
    end: date | None = None,
    status: SaleStatus | None = None,
) -> list[Sale]:
    query = (
        select(Sale).options(selectinload(Sale.items)).order_by(Sale.created_at.desc())
    )
    start_dt, end_dt = datetime_bounds(start, end)
    if start_dt:
        query = query.where(Sale.created_at >= start_dt)
    if end_dt:
        query = query.where(Sale.created_at < end_dt)
    if status:
        query = query.where(Sale.status == status)
    return list(db.scalars(query))


def cancel_sale(db: Session, sale_id: int) -> Sale:
    """Cancela uma venda: devolve itens ao estoque e lança estorno no caixa."""
    sale = get_sale(db, sale_id)
    if sale.status == SaleStatus.CANCELLED:
        raise ValueError(f"Venda {sale_id} já está cancelada.")

    for item in sale.items:
        product = get_product(db, item.product_id)
        apply_movement(
            db,
            product,
            MovementType.ENTRY,
            item.quantity,
            reason=f"Cancelamento da venda #{sale.id}",
        )

    sale.status = SaleStatus.CANCELLED
    db.add(
        CashMovement(
            type=CashType.OUT,
            source=CashSource.SALE_REFUND,
            reference_id=sale.id,
            amount=sale.total,
            description=f"Estorno da venda #{sale.id}",
        )
    )
    db.commit()
    db.refresh(sale)
    return sale
