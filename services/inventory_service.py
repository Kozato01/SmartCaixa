from sqlalchemy import select
from sqlalchemy.orm import Session

from database.models import MovementType, Product, StockMovement
from services.product_service import get_product


def apply_movement(
    db: Session,
    product: Product,
    type: MovementType,
    quantity: int,
    reason: str | None = None,
) -> StockMovement:
    """Aplica uma movimentação ao estoque do produto SEM commit (uso em transações compostas).

    ENTRY: quantity = unidades adicionadas (positivo)
    EXIT: quantity = unidades removidas (positivo)
    ADJUSTMENT: quantity = delta aplicado (pode ser negativo)
    """
    if type in (MovementType.ENTRY, MovementType.EXIT) and quantity <= 0:
        raise ValueError("Quantidade deve ser maior que zero.")

    if type == MovementType.ENTRY:
        product.current_stock += quantity
    elif type == MovementType.EXIT:
        if product.current_stock < quantity:
            raise ValueError(
                f"Estoque insuficiente de '{product.name}': "
                f"disponível {product.current_stock}, solicitado {quantity}."
            )
        product.current_stock -= quantity
    else:  # ADJUSTMENT
        if product.current_stock + quantity < 0:
            raise ValueError("Ajuste deixaria o estoque negativo.")
        product.current_stock += quantity

    movement = StockMovement(
        product_id=product.id, type=type, quantity=quantity, reason=reason
    )
    db.add(movement)
    return movement


def add_stock(
    db: Session, product_id: int, quantity: int, reason: str | None = None
) -> StockMovement:
    product = get_product(db, product_id)
    movement = apply_movement(
        db, product, MovementType.ENTRY, quantity, reason or "Entrada de estoque"
    )
    db.commit()
    db.refresh(movement)
    return movement


def adjust_stock(
    db: Session, product_id: int, new_quantity: int, reason: str | None = None
) -> StockMovement:
    if new_quantity < 0:
        raise ValueError("Estoque não pode ser negativo.")
    product = get_product(db, product_id)
    delta = new_quantity - product.current_stock
    movement = apply_movement(
        db,
        product,
        MovementType.ADJUSTMENT,
        delta,
        reason or f"Ajuste de estoque para {new_quantity}",
    )
    db.commit()
    db.refresh(movement)
    return movement


def get_stock(db: Session) -> list[Product]:
    return list(db.scalars(select(Product).order_by(Product.name)))


def low_stock_report(db: Session) -> list[Product]:
    return list(
        db.scalars(
            select(Product)
            .where(Product.current_stock <= Product.min_stock)
            .order_by(Product.current_stock)
        )
    )


def list_movements(
    db: Session, product_id: int | None = None, limit: int = 50
) -> list[StockMovement]:
    query = select(StockMovement).order_by(StockMovement.created_at.desc()).limit(limit)
    if product_id is not None:
        query = query.where(StockMovement.product_id == product_id)
    return list(db.scalars(query))
