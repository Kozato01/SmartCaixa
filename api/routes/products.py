from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from api.schemas import ProductCreate, ProductOut, ProductUpdate
from database.connection import get_db
from services import product_service

router = APIRouter(prefix="/products", tags=["Produtos"])


@router.post("", response_model=ProductOut, status_code=201)
def create_product(payload: ProductCreate, db: Session = Depends(get_db)):
    return product_service.create_product(db, **payload.model_dump())


@router.get("", response_model=list[ProductOut])
def list_products(q: str | None = None, db: Session = Depends(get_db)):
    if q:
        return product_service.find_products(db, q)
    return product_service.list_products(db)


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    return product_service.get_product(db, product_id)


@router.put("/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int, payload: ProductUpdate, db: Session = Depends(get_db)
):
    return product_service.update_product(
        db, product_id, **payload.model_dump(exclude_none=True)
    )


@router.delete("/{product_id}", status_code=204)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product_service.delete_product(db, product_id)
