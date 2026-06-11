from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from database.connection import get_db
from exports.csv_export import EXPORTERS

router = APIRouter(prefix="/reports", tags=["Relatórios"])


@router.get("/{kind}/csv")
def export_csv(kind: str, db: Session = Depends(get_db)):
    exporter = EXPORTERS.get(kind)
    if not exporter:
        raise HTTPException(
            404,
            f"Relatório '{kind}' não existe. Opções: {', '.join(sorted(EXPORTERS))}.",
        )
    csv_content = exporter(db)
    return Response(
        content=csv_content,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{kind}.csv"'},
    )
