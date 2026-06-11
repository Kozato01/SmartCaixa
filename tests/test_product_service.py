from decimal import Decimal

import pytest

from database.models import MovementType, StockMovement
from services import product_service
from services.common import NotFoundError


def test_create_product(db, camiseta):
    assert camiseta.id is not None
    assert camiseta.sku == "CAM001"
    assert camiseta.cost_price == Decimal("25.00")
    assert camiseta.sale_price == Decimal("49.90")
    assert camiseta.current_stock == 50


def test_create_product_registers_initial_stock_movement(db, camiseta):
    movements = db.query(StockMovement).filter_by(product_id=camiseta.id).all()
    assert len(movements) == 1
    assert movements[0].type == MovementType.ENTRY
    assert movements[0].quantity == 50


def test_create_product_duplicate_sku_fails(db, camiseta):
    with pytest.raises(ValueError, match="SKU"):
        product_service.create_product(
            db, name="Outra", sku="cam001", cost_price=1, sale_price=2
        )


def test_update_product(db, camiseta):
    updated = product_service.update_product(
        db, camiseta.id, name="Camiseta Premium", sale_price=59.9
    )
    assert updated.name == "Camiseta Premium"
    assert updated.sale_price == Decimal("59.90")


def test_update_product_rejects_current_stock(db, camiseta):
    with pytest.raises(ValueError, match="atualizáveis"):
        product_service.update_product(db, camiseta.id, current_stock=99)


def test_find_products(db, camiseta):
    assert len(product_service.find_products(db, "camiseta")) == 1
    assert len(product_service.find_products(db, "CAM0")) == 1
    assert len(product_service.find_products(db, "inexistente")) == 0


def test_delete_product(db, camiseta):
    product_service.delete_product(db, camiseta.id)
    with pytest.raises(NotFoundError):
        product_service.get_product(db, camiseta.id)


def test_get_missing_product_raises(db):
    with pytest.raises(NotFoundError):
        product_service.get_product(db, 999)
