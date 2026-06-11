from decimal import Decimal

from services import admin_service, finance_service, product_service, sales_service


def test_reset_apaga_tudo(db, camiseta):
    finance_service.set_initial_balance(db, 1000)
    sales_service.create_sale(db, [{"sku": "CAM001", "quantity": 2, "unit_price": 50}])
    finance_service.create_expense(db, "Aluguel", 300)

    result = admin_service.reset_all_data(db)

    assert result["deleted"]["products"] == 1
    assert result["deleted"]["sales"] == 1
    assert result["cash"]["balance"] == Decimal("0.00")
    assert product_service.list_products(db) == []
    assert sales_service.list_sales(db) == []


def test_reset_com_novo_saldo_inicial(db):
    finance_service.set_initial_balance(db, 50)
    result = admin_service.reset_all_data(db, initial_balance=200)
    assert result["cash"]["initial_balance"] == Decimal("200.00")
    assert result["cash"]["balance"] == Decimal("200.00")


def test_saldo_inicial_pode_ser_corrigido_com_replace(db):
    finance_service.set_initial_balance(db, 100)
    finance_service.set_initial_balance(db, 250, replace=True)
    balance = finance_service.cash_balance(db)
    assert balance["initial_balance"] == Decimal("250.00")
