# SmartCaixa AI

Plataforma de gestão para pequenos negócios com agentes de IA (Google ADK + Gemini):
vendas, estoque, caixa, lucro e relatórios controlados por linguagem natural — digitando,
falando no microfone ou mandando uma foto dos produtos.

## Arquitetura

```
Ionic React (mobile/) ──┬─ navegador (npm run dev)
                        └─ APK Android (Capacitor, mobile/android/)
        │
        ▼
FastAPI (main.py)  →  Services  →  SQLite (data/smartcaixa.db)
        │
        └→ /chat e /chat/photo → ADK Orchestrator → Sales | Inventory | Finance | Analytics Agents
```

## Funcionalidades

- **Início**: saldo do caixa, vendas e lucro do dia, alerta de reposição e atalho para o assistente.
- **Assistente (IA)**: registre vendas e entradas de estoque conversando; aceita **ditado por microfone**
  e **foto dos produtos** ("chegaram esses" = entrada · "esses saíram" = venda).
- **Vendas**: carrinho simples com busca de produto e cancelamento de venda.
- **Estoque**: dois visuais (cartões detalhados ou **lista compacta**, alternados no topo da tela),
  entrada de mercadoria, correção de contagem e alerta de estoque mínimo.
- **Financeiro**: despesas, resumo de lucro por período e exportação CSV.
- **Ajustes** (engrenagem em qualquer aba): definir/corrigir o saldo inicial do caixa e
  **zerar todos os dados** para começar do zero.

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

App em `http://localhost:5173` — abas: Início, Assistente, Vendas, Estoque, Financeiro
(+ tela de Ajustes pela engrenagem). A URL do backend (`VITE_API_URL`) vem do `.env`
da raiz do projeto — o mesmo arquivo do backend (o Vite lê via `envDir`).

### Gerar o APK (Android Studio)

```powershell
cd mobile

# 1. Apontar o app para o backend (escolha UMA opção e edite VITE_API_URL no .env da raiz):
#    - Emulador Android:  VITE_API_URL=http://10.0.2.2:8000
#    - Celular físico:    VITE_API_URL=http://SEU_IP_LOCAL:8000  (ipconfig → IPv4)

# 2. Compilar o web app e sincronizar com o projeto Android
npm run android:sync

# 3. Abrir no Android Studio
npm run android:open
```

No Android Studio: **Build → Build App Bundle(s)/APK(s) → Build APK(s)**.
O APK sai em `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.

Observações:
- O backend precisa estar acessível pelo celular: rode com
  `uvicorn main:app --host 0.0.0.0` e libere a porta 8000 no firewall do Windows.
- `capacitor.config.ts` já está com `androidScheme: http` + `cleartext: true`
  para funcionar com backend HTTP local em desenvolvimento.
- Ícones e splash do Android são gerados a partir de `mobile/assets/`
  (`npx @capacitor/assets generate --android` para regenerar).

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
| `POST /finance/cash/initial` | Saldo inicial do caixa (`replace: true` para corrigir) |
| `GET /analytics/top-products` · `/profit-by-product` · `/stale-products` | Análises |
| `GET /reports/{products\|sales\|expenses\|cash}/csv` | Exportação CSV |
| `POST /chat` | Conversa com o agente (ex.: "vendi 2 camisetas") |
| `POST /chat/photo` | Conversa com foto anexada (multipart: `file` + `message`) |
| `POST /admin/reset` | Zera todos os dados (exige `confirm: true`; aceita `initial_balance`) |

## Estrutura do projeto

```
main.py            ponto de entrada FastAPI
api/               rotas e schemas (Pydantic)
services/          regras de negócio (commitam no banco)
agents/            agentes ADK (orchestrator + especialistas)
tools/             ferramentas dos agentes
database/          modelos SQLAlchemy e conexão SQLite
tests/             pytest (suíte completa do backend)
mobile/            app Ionic React (Vite + Capacitor)
mobile/android/    projeto Android nativo (abrir no Android Studio)
```

## Exemplos de conversa com o agente

- "Cadastre o produto Camiseta Básica, SKU CAM001, compra R$ 25, venda R$ 49,90, estoque 50"
- "Vendi 3 camisetas"
- "Quanto lucrei hoje?"
- "Qual meu caixa atual?"
- "O que preciso repor?"
- "Qual produto vende mais?"
- 📷 foto dos produtos + "chegaram esses para a loja" (dá entrada no estoque)
- 📷 foto dos produtos + "esses saíram" (registra a venda)
