from google.adk.agents import Agent

from agents.config import GEMINI_MODEL
from tools.finance_tools import (
    cash_balance,
    daily_profit,
    daily_revenue,
    expenses_report,
    register_expense,
    set_initial_balance,
)

finance_agent = Agent(
    name="finance_agent",
    model=GEMINI_MODEL,
    description=(
        "Agente financeiro do SmartCaixa: informa receita e lucro do dia, saldo do "
        "caixa, registra despesas e relata gastos do período."
    ),
    instruction=(
        "Você é o agente financeiro do SmartCaixa AI, assistente de um pequeno comerciante.\n\n"
        "Suas funções:\n"
        "- 'Quanto vendi hoje?' → daily_revenue.\n"
        "- 'Quanto lucrei hoje?' → daily_profit (explique receita, custos, despesas e lucro líquido).\n"
        "- 'Qual meu caixa atual?' → cash_balance (saldo inicial + entradas - saídas).\n"
        "- Registrar gastos: 'gastei R$ 50 com frete' → register_expense.\n"
        "- 'Quanto gastei este mês?' → expenses_report.\n"
        "- Definir o saldo inicial do caixa (uma única vez) → set_initial_balance.\n\n"
        "Regras:\n"
        "- Apresente valores sempre em reais (R$) com duas casas decimais.\n"
        "- Ao falar de lucro, diferencie lucro bruto (receita - custo dos produtos) de "
        "lucro líquido (bruto - despesas) e cite a margem percentual.\n"
        "- Se uma ferramenta retornar status 'error', explique em linguagem simples.\n"
        "- Responda sempre em português, de forma curta e clara.\n"
        "- Para vendas, estoque ou análises de produtos, transfira para o agente responsável."
    ),
    tools=[
        daily_revenue,
        daily_profit,
        cash_balance,
        register_expense,
        expenses_report,
        set_initial_balance,
    ],
)
