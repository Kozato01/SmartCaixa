from datetime import date, datetime, time, timedelta
from decimal import ROUND_HALF_UP, Decimal


class NotFoundError(ValueError):
    """Recurso não encontrado (mapeado para HTTP 404 nas rotas)."""


def to_money(value) -> Decimal:
    return Decimal(str(value)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def datetime_bounds(
    start: date | None, end: date | None
) -> tuple[datetime | None, datetime | None]:
    """Converte datas em limites [início do dia start, início do dia seguinte a end)."""
    start_dt = datetime.combine(start, time.min) if start else None
    end_dt = datetime.combine(end + timedelta(days=1), time.min) if end else None
    return start_dt, end_dt
