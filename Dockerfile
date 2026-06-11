# SmartCaixa AI — backend (FastAPI + agentes ADK). O app mobile NÃO entra na imagem.
FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# Dependências primeiro: enquanto requirements.txt não mudar,
# o Docker reaproveita esta camada e o build fica rápido.
COPY requirements.txt .
RUN pip install -r requirements.txt

# Apenas o código do backend (mobile/, tests/ etc. ficam fora — ver .dockerignore)
COPY main.py .
COPY agents/ agents/
COPY api/ api/
COPY database/ database/
COPY exports/ exports/
COPY services/ services/
COPY tools/ tools/

# Usuário sem privilégios; data/ guarda o SQLite (monte um volume aqui)
RUN useradd --create-home appuser \
    && mkdir -p /app/data \
    && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
