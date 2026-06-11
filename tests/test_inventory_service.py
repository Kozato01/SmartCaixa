import pytest

from services import inventory_service, product_service


def test_add_stock(db, camiseta):
    inventory_service.add_stock(db, camiseta.id, 20)
    assert product_service.get_product(db, camiseta.id).current_stock == 70


def test_add_stock_rejects_non_positive(db, camiseta):
    with pytest.raises(ValueError):
        inventory_service.add_stock(db, camiseta.id, 0)


def test_adjust_stock(db, camiseta):
    inventory_service.adjust_stock(db, camiseta.id, 45, reason="Contagem física")
    assert product_service.get_product(db, camiseta.id).current_stock == 45


def test_adjust_stock_rejects_negative(db, camiseta):
    with pytest.raises(ValueError):
        inventory_service.adjust_stock(db, camiseta.id, -5)


def test_low_stock_report(db, camiseta):
    assert inventory_service.low_stock_report(db) == []
    inventory_service.adjust_stock(db, camiseta.id, 10)  # min_stock = 10
    report = inventory_service.low_stock_report(db)
    assert len(report) == 1
    assert report[0].sku == "CAM001"
