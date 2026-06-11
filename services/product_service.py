from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from database.models import MovementType, Product, SaleItem, StockMovement
from services.common import NotFoundError, to_money

UPDATABLE_FIELDS = {
    "name",
    "sku",
    "category",
    "cost_price",
    "sale_price",
    "min_stock",
    "description",
}
MONEY_FIELDS = {"cost_price", "sale_price"}


def create_product(
    db: Session,
    *,
    name: str,
    sku: str,
    cost_price,
    sale_price,
    current_stock: int = 0,
    min_stock: int = 0,
    category: str | None = None,
    description: str | None = None,
) -> Product:
    sku = sku.strip().upper()
    if not name.strip():
        raise ValueError("Nome do produto é obrigatório.")
    if current_stock < 0 or min_stock < 0:
        raise ValueError("Estoque não pode ser negativo.")
    if db.scalar(select(Product).where(Product.sku == sku)):
        raise ValueError(f"Já existe um produto com o SKU '{sku}'.")

    product = Product(
        name=name.strip(),
        sku=sku,
        category=category,
        cost_price=to_money(cost_price),
        sale_price=to_money(sale_price),
        current_stock=current_stock,
        min_stock=min_stock,
        description=description,
    )
    db.add(product)
    db.flush()
    if current_stock > 0:
        db.add(
            StockMovement(
                product_id=product.id,
                type=MovementType.ENTRY,
                quantity=current_stock,
                reason="Estoque inicial",
            )
        )
    db.commit()
    db.refresh(product)
    return product


def get_product(db: Session, product_id: int) -> Product:
    product = db.get(Product, product_id)
    if not product:
        raise NotFoundError(f"Produto {product_id} não encontrado.")
    return product


def get_product_by_sku(db: Session, sku: str) -> Product:
    product = db.scalar(select(Product).where(Product.sku == sku.strip().upper()))
    if not product:
        raise NotFoundError(f"Produto com SKU '{sku}' não encontrado.")
    return product


def list_products(db: Session) -> list[Product]:
    return list(db.scalars(select(Product).order_by(Product.name)))


def find_products(db: Session, query: str) -> list[Product]:
    pattern = f"%{query.strip()}%"
    return list(
        db.scalars(
            select(Product)
            .where(
                or_(
                    Product.name.ilike(pattern),
                    Product.sku.ilike(pattern),
                    Product.category.ilike(pattern),
                )
            )
            .order_by(Product.name)
        )
    )


def update_product(db: Session, product_id: int, **fields) -> Product:
    product = get_product(db, product_id)
    invalid = set(fields) - UPDATABLE_FIELDS
    if invalid:
        raise ValueError(f"Campos não atualizáveis: {', '.join(sorted(invalid))}.")
    for key, value in fields.items():
        if value is None:
            continue
        if key == "sku":
            value = value.strip().upper()
            existing = db.scalar(select(Product).where(Product.sku == value))
            if existing and existing.id != product.id:
                raise ValueError(f"Já existe um produto com o SKU '{value}'.")
        if key in MONEY_FIELDS:
            value = to_money(value)
        setattr(product, key, value)
    db.commit()
    db.refresh(product)
    return product


def delete_product(db: Session, product_id: int) -> None:
    product = get_product(db, product_id)
    has_sales = db.scalar(select(SaleItem.id).where(SaleItem.product_id == product_id))
    if has_sales:
        raise ValueError(
            "Produto possui vendas registradas e não pode ser excluído "
            "(o histórico de relatórios depende dele)."
        )
    for movement in product.movements:
        db.delete(movement)
    db.delete(product)
    db.commit()
