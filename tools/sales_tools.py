from datetime import date

from database.connection import SessionLocal
from services import sales_service
from tools.common import error, resolve_product, sale_to_dict, success


def create_sale(items: list[dict]) -> dict:
    """Registra uma nova venda, baixando o estoque e lançando o valor no caixa.

    Args:
        items: Lista de itens vendidos. Cada item é um objeto com as chaves:
            - 'product' (str, obrigatório): SKU ou nome do produto. Ex: 'CAM001' ou 'camiseta'.
            - 'quantity' (int, obrigatório): quantidade vendida.
            - 'unit_price' (float, opcional): preço unitário cobrado; se omitido,
              usa o preço de venda cadastrado do produto.
            Ex: [{"product": "camiseta", "quantity": 2}, {"product": "BER001", "quantity": 1}]

    Returns:
        Dados da venda registrada (id, total, itens) ou mensagem de erro.
    """
    try:
        with SessionLocal() as db:
            resolved = []
            for item in items:
                product = resolve_product(db, str(item.get("product", "")))
                entry = {
                    "product_id": product.id,
                    "quantity": int(item.get("quantity", 0)),
                }
                if item.get("unit_price"):
                    entry["unit_price"] = float(item["unit_price"])
                resolved.append(entry)
            sale = sales_service.create_sale(db, resolved)
            return success(sale=sale_to_dict(sale))
    except ValueError as exc:
        return error(exc)


def get_sale(sale_id: int) -> dict:
    """Consulta uma venda pelo número.

    Args:
        sale_id: Número (id) da venda. Ex: 12.

    Returns:
        Dados da venda: total, status, itens e data.
    """
    try:
        with SessionLocal() as db:
            sale = sales_service.get_sale(db, sale_id)
            return success(sale=sale_to_dict(sale))
    except ValueError as exc:
        return error(exc)


def list_sales_today() -> dict:
    """Lista todas as vendas de hoje, com total geral.

    Returns:
        Vendas do dia e soma total vendida.
    """
    try:
        with SessionLocal() as db:
            today = date.today()
            sales = sales_service.list_sales(db, start=today, end=today)
            total = sum(float(s.total) for s in sales if s.status.value == "COMPLETED")
            return success(
                sales=[sale_to_dict(s) for s in sales],
                total_today=round(total, 2),
            )
    except ValueError as exc:
        return error(exc)


def cancel_sale(sale_id: int) -> dict:
    """Cancela uma venda: devolve os itens ao estoque e estorna o valor do caixa.

    Args:
        sale_id: Número (id) da venda a cancelar.

    Returns:
        Venda cancelada ou mensagem de erro.
    """
    try:
        with SessionLocal() as db:
            sale = sales_service.cancel_sale(db, sale_id)
            return success(sale=sale_to_dict(sale))
    except ValueError as exc:
        return error(exc)
