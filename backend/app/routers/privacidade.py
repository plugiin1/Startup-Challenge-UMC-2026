from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.config import settings
from app.core.deps import exigir_perfil
from app.database import get_db
from app.models import Log, Usuario
from app.schemas import AnonimizacaoOut, ComandaDoClienteOut, LogOut, RetencaoOut
from app.services import log_service, privacidade_service

router = APIRouter(tags=["privacidade"])

@router.get("/logs", response_model=list[LogOut])
def listar_logs(
    acao: str | None = None,
    usuario_id: int | None = None,
    dias: int = Query(default=30, ge=1, le=365),
    limite: int = Query(default=200, ge=1, le=500),
    db: Session = Depends(get_db),
    _: Usuario = Depends(exigir_perfil("GERENTE")),
) -> list[Log]:
    desde = datetime.now(UTC) - timedelta(days=dias)
    query = db.query(Log).filter(Log.criado_em >= desde)
    if acao:
        query = query.filter(Log.acao == acao.upper())
    if usuario_id is not None:
        query = query.filter(Log.usuario_id == usuario_id)
    return query.order_by(Log.id.desc()).limit(limite).all()

@router.get("/privacidade/clientes", response_model=list[ComandaDoClienteOut])
def buscar_cliente(
    termo: str = Query(min_length=3, max_length=80),
    db: Session = Depends(get_db),
    _: Usuario = Depends(exigir_perfil("GERENTE")),
):
    return privacidade_service.buscar_comandas_do_cliente(db, termo)

@router.get("/privacidade/clientes/exportar")
def exportar_cliente(
    termo: str = Query(min_length=3, max_length=80),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(exigir_perfil("GERENTE")),
) -> dict:
    comandas = privacidade_service.buscar_comandas_do_cliente(db, termo)
    log_service.registrar(
        db,
        usuario,
        "DADOS_EXPORTADOS",
        "cliente",
        termo,
        f"{len(comandas)} comandas exportadas a pedido do titular",
    )
    db.commit()
    return privacidade_service.montar_exportacao(comandas)

@router.post("/privacidade/clientes/anonimizar", response_model=AnonimizacaoOut)
def anonimizar_cliente(
    termo: str = Query(min_length=3, max_length=80),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(exigir_perfil("GERENTE")),
) -> AnonimizacaoOut:
    comandas = privacidade_service.buscar_comandas_do_cliente(db, termo)
    total = privacidade_service.anonimizar(comandas)
    log_service.registrar(
        db,
        usuario,
        "DADOS_ANONIMIZADOS",
        "cliente",
        termo,
        f"{total} comandas anonimizadas a pedido do titular",
    )
    db.commit()
    return AnonimizacaoOut(anonimizadas=total)

@router.get("/privacidade/retencao", response_model=RetencaoOut)
def ver_retencao(
    db: Session = Depends(get_db),
    _: Usuario = Depends(exigir_perfil("GERENTE")),
) -> RetencaoOut:
    return RetencaoOut(
        dias=settings.RETENCAO_CLIENTE_DIAS,
        pendentes=len(privacidade_service.comandas_vencidas(db)),
    )

@router.post("/privacidade/retencao", response_model=AnonimizacaoOut)
def aplicar_retencao(
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(exigir_perfil("GERENTE")),
) -> AnonimizacaoOut:
    total = privacidade_service.aplicar_retencao(db)
    if total:
        log_service.registrar(
            db,
            usuario,
            "DADOS_ANONIMIZADOS",
            "retencao",
            None,
            f"{total} comandas anonimizadas por passarem de {settings.RETENCAO_CLIENTE_DIAS} dias",
        )
    db.commit()
    return AnonimizacaoOut(anonimizadas=total)
