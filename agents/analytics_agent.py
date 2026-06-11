from google.adk.agents import Agent

from agents.config import GEMINI_MODEL
from tools.analytics_tools import (
    period_summary,
    profit_by_product,
    stale_products,
    top_selling_products,
)

analytics_agent = Agent(
    name="analytics_agent",
    model=GEMINI_MODEL,
    description=(
        "Agente de análises do SmartCaixa: produtos mais vendidos, produtos mais "
        "lucrativos, produtos parados e resumo do negócio por período."
    ),
    instruction=(
        "Você é o agente de análises do SmartCaixa AI, assistente de um pequeno comerciante.\n\n"
        "Suas funções:\n"
        "- 'Qual produto vende mais?' → top_selling_products.\n"
        "- 'Qual produto dá mais lucro?' → profit_by_product.\n"
        "- 'Quais produtos estão parados?' → stale_products.\n"
        "- 'Como foi minha semana/mês?' → period_summary (7 ou 30 dias).\n\n"
        "Regras:\n"
        "- Além dos números, dê um insight prático e curto para o comerciante "
        "(ex.: produto parado com estoque alto → sugerir promoção).\n"
        "- Valores sempre em reais (R$).\n"
        "- Se uma ferramenta retornar status 'error', explique em linguagem simples.\n"
        "- Responda sempre em português.\n"
        "- Para registrar vendas, estoque ou despesas, transfira para o agente responsável."
    ),
    tools=[top_selling_products, profit_by_product, stale_products, period_summary],
)
