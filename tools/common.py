from sqlalchemy.orm import Session

from database.models import Product, Sale
from services import product_service
from services.common import NotFoundError


def resolve_product(db: Session, identifier: str) -> Product:
    """Encontra um produto por SKU exato ou, na falta, por busca de nome/categoria."""
    try:
        return product_service.get_product_by_sku(db, identifier)
    except NotFoundError:
        pass
    matches = product_service.find_products(db, identifier)
    if len(matches) == 1:
        return matches[0]
    if not matches:
        raise NotFoundError(f"Nenhum produto encontrado para '{identifier}'.")
    options = ", ".join(f"{p.name} (SKU {p.sku})" for p in matches[:5])
    raise ValueError(
        f"Mais de um produto corresponde a '{identifier}': {options}. "
        "Peça ao usuário para especificar o SKU."
    )


def product_to_dict(product: Product) -> dict:
    return {
        "id": product.id,
        "name": product.name,
        "sku": product.sku,
        "category": product.category,
        "cost_price": float(product.cost_price),
        "sale_price": float(product.sale_price),
        "current_stock": product.current_stock,
        "min_stock": product.min_stock,
    }


def sale_to_dict(sale: Sale) -> dict:
    return {
        "id": sale.id,
        "total": float(sale.total),
        "status": sale.status.value,
        "created_at": sale.created_at.isoformat(),
        "items": [
            {
                "product_id": item.product_id,
                "quantity": item.quantity,
                "unit_price": float(item.unit_price),
                "subtotal": float(item.subtotal),
            }
            for item in sale.items
        ],
    }


def success(**data) -> dict:
    return {"status": "success", **data}


def error(exc: Exception) -> dict:
    return {"status": "error", "message": str(exc)}
