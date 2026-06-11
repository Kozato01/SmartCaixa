# SmartCaixa AI

Plataforma de gestão para pequenos negócios com agentes de IA (Google ADK + Gemini):
vendas, estoque, caixa, lucro e relatórios controlados por linguagem natural.

## Arquitetura

```
Ionic React (mobile/)  →  FastAPI (main.py)  →  Services  →  SQLite (data/smartcaixa.db)
                              │
                              └→ /chat → ADK Orchestrator → Sales | Inventory | Finance | Analytics Agents
```

## Como rodar

### Backend

```powershell
# 1. Dependências (uma vez)
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# 2. Configurar a chave do Gemini
copy .env.example .env   # e preencher GOOGLE_API_KEY

# 3. Subir a API
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

API em `http://localhost:8000` · documentação interativa em `http://localhost:8000/docs`.

### App mobile (Ionic React)

```powershell
cd mobile
npm install
npm run dev
```

App em `http://localhost:5173` (5 abas: Início, Vendas, Estoque, Financeiro, Assistente).

### Testar os agentes no ADK Web (opcional)

```powershell
.\.venv\Scripts\activate
adk web
```

### Testes

```powershell
.\.venv\Scripts\python.exe -m pytest tests
```

## Endpoints principais

| Rota | Função |
|---|---|
| `POST/GET/PUT/DELETE /products` | CRUD de produtos |
| `GET /stock` · `/stock/low` · `POST /stock/entry` · `/stock/adjust` | Estoque |
| `POST /sales` · `GET /sales` · `POST /sales/{id}/cancel` | Vendas |
| `POST /expenses` · `GET /finance/summary` · `GET /finance/cash` | Financeiro |
| `GET /analytics/top-products` · `/profit-by-product` · `/stale-products` | Análises |
| `GET /reports/{products\|sales\|expenses\|cash}/csv` | Exportação CSV |
| `POST /chat` | Conversa com o agente (ex.: "vendi 2 camisetas") |

## Exemplos de conversa com o agente

- "Cadastre o produto Camiseta Básica, SKU CAM001, compra R$ 25, venda R$ 49,90, estoque 50"
- "Vendi 3 camisetas"
- "Quanto lucrei hoje?"
- "Qual meu caixa atual?"
- "O que preciso repor?"
- "Qual produto vende mais?"
