from decimal import Decimal

from services import analytics_service, product_service, sales_service


def _setup_two_products(db, camiseta):
    bermuda = product_service.create_product(
        db,
        name="Bermuda Jeans",
        sku="BER001",
        cost_price=40,
        sale_price="80.00",
        current_stock=30,
        min_stock=5,
    )
    sales_service.create_sale(db, [{"product_id": camiseta.id, "quantity": 5}])
    sales_service.create_sale(db, [{"product_id": bermuda.id, "quantity": 2}])
    return bermuda


def test_top_selling_products(db, camiseta):
    _setup_two_products(db, camiseta)
    top = analytics_service.top_selling_products(db)
    assert top[0]["sku"] == "CAM001"
    assert top[0]["quantity_sold"] == 5
    assert top[0]["revenue"] == Decimal("249.50")


def test_profit_by_product(db, camiseta):
    _setup_two_products(db, camiseta)
    ranking = analytics_service.profit_by_product(db)
    # camiseta: 5 * (49.90 - 25) = 124.50 | bermuda: 2 * (80 - 40) = 80.00
    assert ranking[0]["sku"] == "CAM001"
    assert ranking[0]["profit"] == Decimal("124.50")
    assert ranking[1]["profit"] == Decimal("80.00")


def test_stale_products(db, camiseta):
    parado = product_service.create_product(
        db, name="Boné", sku="BON001", cost_price=10, sale_price=20, current_stock=5
    )
    sales_service.create_sale(db, [{"product_id": camiseta.id, "quantity": 1}])
    stale = analytics_service.stale_products(db, days=30)
    skus = [p["sku"] for p in stale]
    assert "BON001" in skus
    assert "CAM001" not in skus


def test_period_summary(db, camiseta):
    _setup_two_products(db, camiseta)
    summary = analytics_service.period_summary(db)
    assert summary["sales_count"] == 2
    assert len(summary["top_products"]) == 2
    assert summary["revenue"] == Decimal("409.50")
