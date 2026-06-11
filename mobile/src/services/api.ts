const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export interface Product {
  id: number;
  name: string;
  sku: string;
  category: string | null;
  cost_price: number;
  sale_price: number;
  current_stock: number;
  min_stock: number;
  description: string | null;
  created_at: string;
}

export interface ProductInput {
  name: string;
  sku: string;
  category?: string;
  cost_price: number;
  sale_price: number;
  current_stock?: number;
  min_stock?: number;
  description?: string;
}

export interface SaleItem {
  product_id: number;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Sale {
  id: number;
  total: number;
  status: 'COMPLETED' | 'CANCELLED';
  created_at: string;
  items: SaleItem[];
}

export interface Expense {
  id: number;
  description: string;
  category: string | null;
  amount: number;
  created_at: string;
}

export interface CashBalance {
  initial_balance: number;
  total_in: number;
  total_out: number;
  balance: number;
}

export interface FinanceSummary {
  revenue: number;
  cogs: number;
  gross_profit: number;
  expenses: number;
  net_profit: number;
  margin_percent: number;
}

export interface ChatReply {
  response: string;
  session_id: string;
}

export interface ResetResult {
  deleted: Record<string, number>;
  cash: CashBalance;
}

async function handleResponse<T>(resp: Response): Promise<T> {
  if (!resp.ok) {
    let detail = `Erro ${resp.status}`;
    try {
      const body = await resp.json();
      if (typeof body.detail === 'string') detail = body.detail;
    } catch {
      /* corpo não-JSON: mantém mensagem padrão */
    }
    throw new Error(detail);
  }
  if (resp.status === 204) return undefined as T;
  return resp.json() as Promise<T>;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let resp: Response;
  try {
    resp = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Não foi possível conectar ao servidor. O backend está rodando?');
  }
  return handleResponse<T>(resp);
}

const post = (body: unknown): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body),
});

export const todayISO = (): string => new Date().toISOString().slice(0, 10);

export const daysAgoISO = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

export const brl = (value: number): string =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const api = {
  // Produtos
  listProducts: (q?: string) =>
    request<Product[]>(`/products${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  createProduct: (data: ProductInput) => request<Product>('/products', post(data)),
  updateProduct: (id: number, data: Partial<ProductInput>) =>
    request<Product>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (id: number) =>
    request<void>(`/products/${id}`, { method: 'DELETE' }),

  // Estoque
  getStock: () => request<Product[]>('/stock'),
  lowStock: () => request<Product[]>('/stock/low'),
  stockEntry: (product_id: number, quantity: number, reason?: string) =>
    request('/stock/entry', post({ product_id, quantity, reason })),
  stockAdjust: (product_id: number, new_quantity: number, reason?: string) =>
    request('/stock/adjust', post({ product_id, new_quantity, reason })),

  // Vendas
  createSale: (items: { product_id: number; quantity: number }[]) =>
    request<Sale>('/sales', post({ items })),
  listSales: (start?: string, end?: string) => {
    const params = new URLSearchParams();
    if (start) params.set('start', start);
    if (end) params.set('end', end);
    const qs = params.toString();
    return request<Sale[]>(`/sales${qs ? `?${qs}` : ''}`);
  },
  cancelSale: (id: number) => request<Sale>(`/sales/${id}/cancel`, { method: 'POST' }),

  // Financeiro
  createExpense: (description: string, amount: number, category?: string) =>
    request<Expense>('/expenses', post({ description, amount, category })),
  listExpenses: (start?: string, end?: string) => {
    const params = new URLSearchParams();
    if (start) params.set('start', start);
    if (end) params.set('end', end);
    const qs = params.toString();
    return request<Expense[]>(`/expenses${qs ? `?${qs}` : ''}`);
  },
  financeSummary: (start?: string, end?: string) => {
    const params = new URLSearchParams();
    if (start) params.set('start', start);
    if (end) params.set('end', end);
    const qs = params.toString();
    return request<FinanceSummary>(`/finance/summary${qs ? `?${qs}` : ''}`);
  },
  cashBalance: () => request<CashBalance>('/finance/cash'),
  setInitialBalance: (amount: number, replace = false) =>
    request<CashBalance>('/finance/cash/initial', post({ amount, replace })),

  // Administração
  resetAllData: (initial_balance?: number) =>
    request<ResetResult>(
      '/admin/reset',
      post({ confirm: true, initial_balance: initial_balance ?? null }),
    ),

  // Relatórios
  csvUrl: (kind: 'products' | 'sales' | 'expenses' | 'cash') =>
    `${API_URL}/reports/${kind}/csv`,

  // Chat
  chat: (message: string, session_id?: string) =>
    request<ChatReply>('/chat', post({ message, session_id })),
  chatPhoto: async (
    file: File,
    message: string,
    session_id?: string,
  ): Promise<ChatReply> => {
    const form = new FormData();
    form.append('file', file);
    form.append('message', message);
    if (session_id) form.append('session_id', session_id);
    let resp: Response;
    try {
      resp = await fetch(`${API_URL}/chat/photo`, { method: 'POST', body: form });
    } catch {
      throw new Error('Não foi possível conectar ao servidor. O backend está rodando?');
    }
    return handleResponse<ChatReply>(resp);
  },
};
