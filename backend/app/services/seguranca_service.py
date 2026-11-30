from datetime import UTC, datetime, timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import Log

MAX_TENTATIVAS = 5
JANELA_MINUTOS = 15

def _para_utc(valor: datetime | None) -> datetime | None:
    if valor is None:
        return None
    return valor if valor.tzinfo else valor.replace(tzinfo=UTC)

def _desde(email: str):
    return select(func.max(Log.criado_em)).where(
        Log.acao == "LOGIN", Log.entidade_id == email
    ).scalar_subquery()

def tentativas_falhas(db: Session, email: str) -> int:
    inicio = datetime.now(UTC) - timedelta(minutes=JANELA_MINUTOS)
    ultimo_acerto = _desde(email)
    return (
        db.query(func.count(Log.id))
        .filter(
            Log.acao == "LOGIN_FALHOU",
            Log.entidade_id == email,
            Log.criado_em >= inicio,
            or_(ultimo_acerto.is_(None), Log.criado_em > ultimo_acerto),
        )
        .scalar()
        or 0
    )

def minutos_de_espera(db: Session, email: str) -> int:
    ultima = (
        db.query(func.max(Log.criado_em))
        .filter(Log.acao == "LOGIN_FALHOU", Log.entidade_id == email)
        .scalar()
    )
    ultima = _para_utc(ultima)
    if ultima is None:
        return JANELA_MINUTOS

    libera = ultima + timedelta(minutes=JANELA_MINUTOS)
    restante = (libera - datetime.now(UTC)).total_seconds() / 60
    return max(1, int(restante) + 1)

def login_bloqueado(db: Session, email: str) -> bool:
    return tentativas_falhas(db, email) >= MAX_TENTATIVAS
