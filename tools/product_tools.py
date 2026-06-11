from database.connection import SessionLocal
from services import product_service
from tools.common import error, product_to_dict, success


def create_product(
    name: str,
    sku: str,
    cost_price: float,
    sale_price: float,
    current_stock: int = 0,
    min_stock: int = 0,
    category: str = "",
    description: str = "",
) -> dict:
    """Cadastra um novo produto na loja.

    Args:
        name: Nome do produto. Ex: 'Camiseta Básica'.
        sku: Código único do produto. Ex: 'CAM001'.
        cost_price: Preço de compra (custo) em reais. Ex: 25.0.
        sale_price: Preço de venda em reais. Ex: 49.90.
        current_stock: Quantidade inicial em estoque (opcional).
        min_stock: Estoque mínimo para alerta de reposição (opcional).
        category: Categoria do produto (opcional). Ex: 'Roupas'.
        description: Descrição livre (opcional).

    Returns:
        Dados do produto criado ou mensagem de erro.
    """
    try:
        with SessionLocal() as db:
            product = product_service.create_product(
                db,
                name=name,
                sku=sku,
                cost_price=cost_price,
                sale_price=sale_price,
                current_stock=current_stock,
                min_stock=min_stock,
                category=category or None,
                description=description or None,
            )
            return success(product=product_to_dict(product))
    except ValueError as exc:
        return error(exc)


def find_product(query: str) -> dict:
    """Busca produtos por nome, SKU ou categoria.

    Args:
        query: Texto da busca. Ex: 'camiseta', 'CAM001', 'roupas'.

    Returns:
        Lista de produtos encontrados com preço e estoque.
    """
    try:
        with SessionLocal() as db:
            products = product_service.find_products(db, query)
            return success(products=[product_to_dict(p) for p in products])
    except ValueError as exc:
        return error(exc)


def list_products() -> dict:
    """Lista todos os produtos cadastrados na loja, com preços e estoque atual.

    Returns:
        Lista completa de produtos.
    """
    try:
        with SessionLocal() as db:
            products = product_service.list_products(db)
            return success(products=[product_to_dict(p) for p in products])
    except ValueError as exc:
        return error(exc)
