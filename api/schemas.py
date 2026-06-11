from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

# ---------- Produtos ----------


class ProductBase(BaseModel):
    name: str
    sku: str
    category: str | None = None
    cost_price: float = Field(ge=0)
    sale_price: float = Field(ge=0)
    min_stock: int = Field(default=0, ge=0)
    description: str | None = None


class ProductCreate(ProductBase):
    current_stock: int = Field(default=0, ge=0)


class ProductUpdate(BaseModel):
    name: str | None = None
    sku: str | None = None
    category: str | None = None
    cost_price: float | None = Field(default=None, ge=0)
    sale_price: float | None = Field(default=None, ge=0)
    min_stock: int | None = Field(default=None, ge=0)
    description: str | None = None


class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    current_stock: int
    created_at: datetime


# ---------- Estoque ----------


class StockEntryIn(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)
    reason: str | None = None


class StockAdjustIn(BaseModel):
    product_id: int
    new_quantity: int = Field(ge=0)
    reason: str | None = None


class MovementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    type: str
    quantity: int
    reason: str | None
    created_at: datetime


# ---------- Vendas ----------


class SaleItemIn(BaseModel):
    product_id: int | None = None
    sku: str | None = None
    quantity: int = Field(gt=0)
    unit_price: float | None = Field(default=None, gt=0)


class SaleCreate(BaseModel):
    items: list[SaleItemIn] = Field(min_length=1)


class SaleItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    product_id: int
    quantity: int
    unit_price: float
    subtotal: float


class SaleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    total: float
    status: str
    created_at: datetime
    items: list[SaleItemOut]


# ---------- Financeiro ----------


class ExpenseCreate(BaseModel):
    description: str
    amount: float = Field(gt=0)
    category: str | None = None


class ExpenseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    description: str
    category: str | None
    amount: float
    created_at: datetime


class InitialBalanceIn(BaseModel):
    amount: float = Field(ge=0)
    replace: bool = False


class CashBalanceOut(BaseModel):
    initial_balance: float
    total_in: float
    total_out: float
    balance: float


class FinanceSummaryOut(BaseModel):
    revenue: float
    cogs: float
    gross_profit: float
    expenses: float
    net_profit: float
    margin_percent: float


# ---------- Administração ----------


class ResetDataIn(BaseModel):
    confirm: bool = False
    initial_balance: float | None = Field(default=None, ge=0)


class ResetDataOut(BaseModel):
    deleted: dict[str, int]
    cash: CashBalanceOut


# ---------- Chat ----------


class ChatRequest(BaseModel):
    message: str
    session_id: str | None = None


class ChatResponse(BaseModel):
    response: str
    session_id: str
