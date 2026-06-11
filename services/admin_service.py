from sqlalchemy import delete
from sqlalchemy.orm import Session

from database.models import (
    CashMovement,
    Expense,
    Product,
    Sale,
    SaleItem,
    StockMovement,
)
from services import finance_service


def reset_all_data(db: Session, initial_balance=None) -> dict:
    """Apaga todos os dados do negócio (produtos, vendas, estoque, despesas e caixa).

    Opcionalmente já define um novo saldo inicial após a limpeza.
    """
    deleted: dict[str, int] = {}
    # Ordem respeita as FKs: itens antes das vendas, movimentos antes dos produtos.
    for label, model in [
        ("sale_items", SaleItem),
        ("sales", Sale),
        ("stock_movements", StockMovement),
        ("cash_movements", CashMovement),
        ("expenses", Expense),
        ("products", Product),
    ]:
        result = db.execute(delete(model))
        deleted[label] = result.rowcount or 0
    db.commit()

    if initial_balance is not None:
        finance_service.set_initial_balance(db, initial_balance)

    return {"deleted": deleted, "cash": finance_service.cash_balance(db)}
