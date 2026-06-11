from datetime import date, timedelta

from database.connection import SessionLocal
from services import finance_service
from tools.common import error, success


def daily_revenue() -> dict:
    """Informa quanto a loja vendeu (faturou) hoje.

    Returns:
        Receita total de hoje em reais.
    """
    try:
        with SessionLocal() as db:
            today = date.today()
            value = finance_service.revenue(db, start=today, end=today)
            return success(date=today.isoformat(), revenue=float(value))
    except ValueError as exc:
        return error(exc)


def daily_profit() -> dict:
    """Informa o lucro de hoje: receita, custo dos produtos, despesas, lucro líquido e margem.

    Returns:
        Resumo financeiro de hoje.
    """
    try:
        with SessionLocal() as db:
            today = date.today()
            summary = finance_service.profit_summary(db, start=today, end=today)
            return success(
                date=today.isoformat(),
                **{k: float(v) for k, v in summary.items()},
            )
    except ValueError as exc:
        return error(exc)


def cash_balance() -> dict:
    """Consulta a situação atual do caixa: saldo inicial, entradas, saídas e saldo atual.

    Returns:
        Saldo do caixa em reais.
    """
    try:
        with SessionLocal() as db:
            balance = finance_service.cash_balance(db)
            return success(**{k: float(v) for k, v in balance.items()})
    except ValueError as exc:
        return error(exc)


def register_expense(description: str, amount: float, category: str = "") -> dict:
    """Registra uma despesa do negócio (compra, transporte, marketing etc.), saindo do caixa.

    Args:
        description: Descrição da despesa. Ex: 'Frete das camisetas'.
        amount: Valor em reais (maior que zero). Ex: 50.0.
        category: Categoria (opcional). Ex: 'Transporte', 'Marketing'.

    Returns:
        Despesa registrada.
    """
    try:
        with SessionLocal() as db:
            expense = finance_service.create_expense(
                db, description, amount, category or None
            )
            return success(
                expense={
                    "id": expense.id,
                    "description": expense.description,
                    "category": expense.category,
                    "amount": float(expense.amount),
                }
            )
    except ValueError as exc:
        return error(exc)


def expenses_report(days: int = 30) -> dict:
    """Lista as despesas dos últimos N dias com o total gasto.

    Args:
        days: Quantidade de dias para trás (padrão 30).

    Returns:
        Lista de despesas e total do período.
    """
    try:
        with SessionLocal() as db:
            start = date.today() - timedelta(days=days)
            expenses = finance_service.list_expenses(db, start=start, end=date.today())
            return success(
                expenses=[
                    {
                        "id": e.id,
                        "date": e.created_at.isoformat(),
                        "description": e.description,
                        "category": e.category,
                        "amount": float(e.amount),
                    }
                    for e in expenses
                ],
                total=round(sum(float(e.amount) for e in expenses), 2),
            )
    except ValueError as exc:
        return error(exc)


def set_initial_balance(amount: float) -> dict:
    """Define o saldo inicial do caixa (só pode ser feito uma vez).

    Args:
        amount: Valor inicial do caixa em reais. Ex: 1000.0.

    Returns:
        Saldo do caixa atualizado.
    """
    try:
        with SessionLocal() as db:
            finance_service.set_initial_balance(db, amount)
            balance = finance_service.cash_balance(db)
            return success(**{k: float(v) for k, v in balance.items()})
    except ValueError as exc:
        return error(exc)
