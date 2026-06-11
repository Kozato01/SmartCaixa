import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import models  # noqa: F401 — registra as tabelas
from database.connection import Base
from services import product_service


@pytest.fixture()
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    session = TestingSession()
    yield session
    session.close()
    engine.dispose()


@pytest.fixture()
def camiseta(db):
    return product_service.create_product(
        db,
        name="Camiseta Básica",
        sku="CAM001",
        cost_price=25,
        sale_price="49.90",
        current_stock=50,
        min_stock=10,
        category="Roupas",
    )


@pytest.fixture()
def client(db):
    from fastapi.testclient import TestClient

    from database.connection import get_db
    from main import app

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
