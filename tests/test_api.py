def test_full_sale_flow_via_api(client):
    """Fluxo E2E: produto → entrada de estoque → venda → caixa/lucro → CSV."""
    # 1. Cadastrar produto
    resp = client.post(
        "/products",
        json={
            "name": "Camiseta Básica",
            "sku": "CAM001",
            "cost_price": 25,
            "sale_price": 49.90,
            "current_stock": 30,
            "min_stock": 5,
        },
    )
    assert resp.status_code == 201, resp.text
    product_id = resp.json()["id"]

    # 2. Entrada de estoque
    resp = client.post(
        "/stock/entry", json={"product_id": product_id, "quantity": 20}
    )
    assert resp.status_code == 201
    assert client.get("/stock").json()[0]["current_stock"] == 50

    # 3. Registrar venda
    resp = client.post(
        "/sales", json={"items": [{"product_id": product_id, "quantity": 2}]}
    )
    assert resp.status_code == 201
    sale = resp.json()
    assert sale["total"] == 99.80

    # 4. Estoque baixou, caixa subiu
    assert client.get("/stock").json()[0]["current_stock"] == 48
    cash = client.get("/finance/cash").json()
    assert cash["balance"] == 99.80

    # 5. Despesa e resumo financeiro
    client.post("/expenses", json={"description": "Frete", "amount": 10})
    summary = client.get("/finance/summary").json()
    assert summary["net_profit"] == 39.80

    # 6. Exportar CSV
    resp = client.get("/reports/sales/csv")
    assert resp.status_code == 200
    assert "venda_id" in resp.text


def test_validation_errors(client):
    assert client.get("/products/999").status_code == 404
    assert (
        client.post(
            "/sales", json={"items": [{"product_id": 999, "quantity": 1}]}
        ).status_code
        == 404
    )
    resp = client.post(
        "/products",
        json={"name": "X", "sku": "X1", "cost_price": -1, "sale_price": 1},
    )
    assert resp.status_code == 422  # validação Pydantic

    assert client.get("/reports/nope/csv").status_code == 404


def test_cancel_sale_via_api(client):
    client.post(
        "/products",
        json={
            "name": "Boné",
            "sku": "BON001",
            "cost_price": 10,
            "sale_price": 20,
            "current_stock": 10,
        },
    )
    sale = client.post(
        "/sales", json={"items": [{"sku": "BON001", "quantity": 3}]}
    ).json()
    resp = client.post(f"/sales/{sale['id']}/cancel")
    assert resp.status_code == 200
    assert resp.json()["status"] == "CANCELLED"
    assert client.get("/stock").json()[0]["current_stock"] == 10
    assert client.get("/finance/cash").json()["balance"] == 0.0
