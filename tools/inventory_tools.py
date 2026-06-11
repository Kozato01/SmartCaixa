from database.connection import SessionLocal
from services import inventory_service
from tools.common import error, product_to_dict, resolve_product, success


def get_stock(product: str = "") -> dict:
    """Consulta o estoque atual. Sem argumento, retorna o estoque de todos os produtos.

    Args:
        product: SKU ou nome do produto (opcional). Ex: 'CAM001' ou 'camiseta'.

    Returns:
        Estoque atual do produto (ou de todos os produtos).
    """
    try:
        with SessionLocal() as db:
            if product:
                found = resolve_product(db, product)
                return success(product=product_to_dict(found))
            products = inventory_service.get_stock(db)
            return success(products=[product_to_dict(p) for p in products])
    except ValueError as exc:
        return error(exc)


def add_stock(product: str, quantity: int, reason: str = "") -> dict:
    """Registra entrada de mercadoria no estoque (compra/reposição).

    Args:
        product: SKU ou nome do produto. Ex: 'CAM001' ou 'camiseta preta'.
        quantity: Quantidade de unidades a adicionar (maior que zero).
        reason: Motivo da entrada (opcional). Ex: 'Compra do fornecedor'.

    Returns:
        Produto com o estoque atualizado.
    """
    try:
        with SessionLocal() as db:
            found = resolve_product(db, product)
            inventory_service.add_stock(db, found.id, quantity, reason or None)
            return success(product=product_to_dict(found))
    except ValueError as exc:
        return error(exc)


def adjust_stock(product: str, new_quantity: int, reason: str = "") -> dict:
    """Corrige o estoque de um produto para uma quantidade exata (contagem/ajuste).

    Args:
        product: SKU ou nome do produto.
        new_quantity: Nova quantidade total em estoque. Ex: 45.
        reason: Motivo do ajuste (opcional). Ex: 'Contagem física'.

    Returns:
        Produto com o estoque corrigido.
    """
    try:
        with SessionLocal() as db:
            found = resolve_product(db, product)
            inventory_service.adjust_stock(db, found.id, new_quantity, reason or None)
            return success(product=product_to_dict(found))
    except ValueError as exc:
        return error(exc)


def low_stock_report() -> dict:
    """Lista os produtos com estoque baixo (no nível mínimo ou abaixo), que precisam de reposição.

    Returns:
        Produtos com estoque crítico.
    """
    try:
        with SessionLocal() as db:
            products = inventory_service.low_stock_report(db)
            return success(products=[product_to_dict(p) for p in products])
    except ValueError as exc:
        return error(exc)
