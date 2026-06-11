from decimal import Decimal

import pytest

from database.models import CashMovement, CashType, SaleStatus
from services import finance_service, product_service, sales_service


def test_create_sale_updates_stock_and_cash(db, camiseta):
    sale = sales_service.create_sale(
        db, [{"product_id": camiseta.id, "quantity": 2}]
    )
    assert sale.total == Decimal("99.80")
    assert sale.status == SaleStatus.COMPLETED
    assert product_service.get_product(db, camiseta.id).current_stock == 48

    balance = finance_service.cash_balance(db)
    assert balance["total_in"] == Decimal("99.80")
    assert balance["balance"] == Decimal("99.80")


def test_create_sale_by_sku_with_custom_price(db, camiseta):
    sale = sales_service.create_sale(
        db, [{"sku": "CAM001", "quantity": 3, "unit_price": 50}]
    )
    assert sale.total == Decimal("150.00")


def test_create_sale_insufficient_stock_fails(db, camiseta):
    with pytest.raises(ValueError, match="insuficiente"):
        sales_service.create_sale(db, [{"product_id": camiseta.id, "quantity": 51}])


def test_create_sale_requires_items(db):
    with pytest.raises(ValueError):
        sales_service.create_sale(db, [])


def test_cancel_sale_restores_stock_and_refunds_cash(db, camiseta):
    sale = sales_service.create_sale(db, [{"product_id": camiseta.id, "quantity": 5}])
    cancelled = sales_service.cancel_sale(db, sale.id)

    assert cancelled.status == SaleStatus.CANCELLED
    assert product_service.get_product(db, camiseta.id).current_stock == 50

    balance = finance_service.cash_balance(db)
    assert balance["balance"] == Decimal("0.00")
    refunds = db.query(CashMovement).filter_by(type=CashType.OUT).all()
    assert len(refunds) == 1


def test_cancel_sale_twice_fails(db, camiseta):
    sale = sales_service.create_sale(db, [{"product_id": camiseta.id, "quantity": 1}])
    sales_service.cancel_sale(db, sale.id)
    with pytest.raises(ValueError, match="cancelada"):
        sales_service.cancel_sale(db, sale.id)
