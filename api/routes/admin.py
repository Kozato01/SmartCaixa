from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from api.schemas import ResetDataIn, ResetDataOut
from database.connection import get_db
from services import admin_service

router = APIRouter(tags=["Administração"])


@router.post("/admin/reset", response_model=ResetDataOut)
def reset_all_data(payload: ResetDataIn, db: Session = Depends(get_db)):
    if not payload.confirm:
        raise ValueError(
            "Para zerar os dados, envie confirm=true. Essa ação não pode ser desfeita."
        )
    return admin_service.reset_all_data(db, payload.initial_balance)
