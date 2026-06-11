from dotenv import load_dotenv

load_dotenv()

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
