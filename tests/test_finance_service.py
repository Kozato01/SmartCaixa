from decimal import Decimal

import pytest

from services import finance_service, sales_service


def test_expense_creates_cash_out(db):
    finance_service.create_expense(db, "Transporte", 50, category="Logística")
    balance = finance_service.cash_balance(db)
    assert balance["total_out"] == Decimal("50.00")
    assert balance["balance"] == Decimal("-50.00")


def test_expense_requires_positive_amount(db):
    with pytest.raises(ValueError):
        finance_service.create_expense(db, "Inválida", 0)


def test_initial_balance_only_once(db):
    finance_service.set_initial_balance(db, 1000)
    with pytest.raises(ValueError, match="já foi definido"):
        finance_service.set_initial_balance(db, 500)
    balance = finance_service.cash_balance(db)
    assert balance["initial_balance"] == Decimal("1000.00")
    assert balance["balance"] == Decimal("1000.00")


def test_cash_balance_spec_example(db, camiseta):
    """Exemplo da spec: inicial 1000 + entradas 850 - saídas 200 = 1650."""
    finance_service.set_initial_balance(db, 1000)
    sales_service.create_sale(
        db, [{"sku": "CAM001", "quantity": 17, "unit_price": 50}]
    )  # entrada 850
    finance_service.create_expense(db, "Compras", 200)

    balance = finance_service.cash_balance(db)
    assert balance["initial_balance"] == Decimal("1000.00")
    assert balance["total_in"] == Decimal("850.00")
    assert balance["total_out"] == Decimal("200.00")
    assert balance["balance"] == Decimal("1650.00")


def test_profit_summary(db, camiseta):
    # 2 camisetas: receita 99.80, custo 50.00, bruto 49.80
    sales_service.create_sale(db, [{"product_id": camiseta.id, "quantity": 2}])
    finance_service.create_expense(db, "Marketing", 10)

    summary = finance_service.profit_summary(db)
    assert summary["revenue"] == Decimal("99.80")
    assert summary["cogs"] == Decimal("50.00")
    assert summary["gross_profit"] == Decimal("49.80")
    assert summary["expenses"] == Decimal("10.00")
    assert summary["net_profit"] == Decimal("39.80")
    assert summary["margin_percent"] == Decimal("39.88")


def test_cancelled_sale_excluded_from_revenue(db, camiseta):
    sale = sales_service.create_sale(db, [{"product_id": camiseta.id, "quantity": 2}])
    sales_service.cancel_sale(db, sale.id)
    assert finance_service.revenue(db) == Decimal("0.00")
