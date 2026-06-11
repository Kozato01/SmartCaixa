from dotenv import load_dotenv

load_dotenv()

import os  # noqa: E402
import secrets  # noqa: E402

from fastapi import FastAPI, Request  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import JSONResponse  # noqa: E402

from api.routes import admin, chat, finance, products, reports, sales, stock  # noqa: E402
from database.connection import init_db  # noqa: E402
from services.common import NotFoundError  # noqa: E402

app = FastAPI(
    title="SmartCaixa AI",
    description="Gestão de vendas, estoque e caixa para pequenos negócios, com agentes de IA.",
    version="0.1.0",
)

# Camada extra de segurança: com API_KEY definida no ambiente (produção),
# toda rota exige o segredo no header X-API-Key — ou em ?key=, único jeito
# de autenticar o download de CSV aberto direto no navegador. Sem API_KEY
# (dev local e testes), a proteção fica desligada. O health check "/" fica
# sempre aberto: o Render o usa para saber se o serviço está vivo.
API_KEY = os.getenv("API_KEY", "")


@app.middleware("http")
async def require_api_key(request: Request, call_next):
    if API_KEY and request.url.path != "/" and request.method != "OPTIONS":
        sent = request.headers.get("x-api-key") or request.query_params.get("key") or ""
        if not secrets.compare_digest(sent, API_KEY):
            return JSONResponse(
                status_code=401,
                content={"detail": "Chave de API ausente ou inválida."},
            )
    return await call_next(request)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Vite dev server (mobile)
        "http://localhost:8100",  # ionic serve
        "http://localhost",  # app Android (Capacitor, androidScheme http)
        "https://localhost",  # app Android (caso androidScheme volte a https)
        "capacitor://localhost",  # app iOS (Capacitor)
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(NotFoundError)
async def not_found_handler(request: Request, exc: NotFoundError):
    return JSONResponse(status_code=404, content={"detail": str(exc)})


@app.exception_handler(ValueError)
async def value_error_handler(request: Request, exc: ValueError):
    return JSONResponse(status_code=400, content={"detail": str(exc)})


init_db()

app.include_router(products.router)
app.include_router(stock.router)
app.include_router(sales.router)
app.include_router(finance.router)
app.include_router(reports.router)
app.include_router(chat.router)
app.include_router(admin.router)


@app.get("/", tags=["Status"])
def health():
    return {"app": "SmartCaixa AI", "status": "ok"}
