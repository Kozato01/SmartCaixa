from datetime import date, timedelta

from database.connection import SessionLocal
from services import analytics_service
from tools.common import error, success


def _period(days: int) -> tuple[date, date]:
    today = date.today()
    return today - timedelta(days=days), today


def _serialize(rows: list[dict]) -> list[dict]:
    return [
        {k: (float(v) if hasattr(v, "quantize") else v) for k, v in row.items()}
        for row in rows
    ]


def top_selling_products(days: int = 30, limit: int = 5) -> dict:
    """Lista os produtos mais vendidos (em quantidade) nos últimos N dias.

    Args:
        days: Período em dias para trás (padrão 30).
        limit: Quantos produtos retornar (padrão 5).

    Returns:
        Ranking de produtos por quantidade vendida, com receita e lucro de cada um.
    """
    try:
        with SessionLocal() as db:
            start, end = _period(days)
            rows = analytics_service.top_selling_products(db, start, end, limit)
            return success(top_products=_serialize(rows))
    except ValueError as exc:
        return error(exc)


def profit_by_product(days: int = 30, limit: int = 5) -> dict:
    """Lista os produtos que geram mais lucro nos últimos N dias.

    Args:
        days: Período em dias para trás (padrão 30).
        limit: Quantos produtos retornar (padrão 5).

    Returns:
        Ranking de produtos por lucro gerado.
    """
    try:
        with SessionLocal() as db:
            start, end = _period(days)
            rows = analytics_service.profit_by_product(db, start, end, limit)
            return success(ranking=_serialize(rows))
    except ValueError as exc:
        return error(exc)


def stale_products(days: int = 30) -> dict:
    """Lista os produtos parados: sem nenhuma venda nos últimos N dias.

    Args:
        days: Período em dias sem venda para considerar o produto parado (padrão 30).

    Returns:
        Produtos sem movimentação no período, com estoque atual.
    """
    try:
        with SessionLocal() as db:
            rows = analytics_service.stale_products(db, days)
            return success(stale_products=_serialize(rows))
    except ValueError as exc:
        return error(exc)


def period_summary(days: int = 7) -> dict:
    """Resumo do negócio nos últimos N dias: receita, custos, despesas, lucro, margem, número de vendas e top produtos.

    Args:
        days: Período em dias para trás (padrão 7).

    Returns:
        Resumo completo do período.
    """
    try:
        with SessionLocal() as db:
            start, end = _period(days)
            summary = analytics_service.period_summary(db, start, end)
            return success(
                period_days=days,
                **{
                    k: (
                        float(v)
                        if hasattr(v, "quantize")
                        else (_serialize(v) if isinstance(v, list) else v)
                    )
                    for k, v in summary.items()
                },
            )
    except ValueError as exc:
        return error(exc)
