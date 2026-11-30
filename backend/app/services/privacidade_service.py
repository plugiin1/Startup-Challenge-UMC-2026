from datetime import UTC, datetime, timedelta

from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Comanda

MARCA_ANONIMA = "[dados removidos]"

def _apenas_digitos(valor: str) -> str:
    return "".join(c for c in valor if c.isdigit())

def buscar_comandas_do_cliente(db: Session, termo: str) -> list[Comanda]:
    termo = (termo or "").strip()
    if len(termo) < 3:
        return []

    digitos = _apenas_digitos(termo)
    filtros = [func.lower(Comanda.cliente).like(f"%{termo.lower()}%")]
    if len(digitos) >= 4:
        filtros.append(Comanda.telefone.like(f"%{digitos}%"))

    return (
        db.query(Comanda)
        .filter(Comanda.cliente != MARCA_ANONIMA)
        .filter(or_(*filtros))
        .order_by(Comanda.aberta_em.desc())
        .limit(200)
        .all()
    )

def montar_exportacao(comandas: list[Comanda]) -> dict:
    return {
        "gerado_em": datetime.now(UTC).isoformat(),
        "aviso": "Documento gerado para atender a um pedido de acesso aos dados, conforme a LGPD.",
        "comandas": [
            {
                "comanda": c.id,
                "cliente": c.cliente,
                "telefone": c.telefone,
                "status": c.status,
                "aberta_em": c.aberta_em.isoformat() if c.aberta_em else None,
                "fechada_em": c.fechada_em.isoformat() if c.fechada_em else None,
                "total": c.total,
                "itens": [
                    {
                        "produto": item.produto_nome,
                        "quantidade": item.quantidade_cobrada,
                        "subtotal": item.subtotal,
                    }
                    for item in c.itens
                ],
            }
            for c in comandas
        ],
    }

def anonimizar(comandas: list[Comanda]) -> int:
    total = 0
    for comanda in comandas:
        if comanda.cliente == MARCA_ANONIMA and comanda.telefone is None:
            continue
        comanda.cliente = MARCA_ANONIMA
        comanda.telefone = None
        total += 1
    return total

def comandas_vencidas(db: Session) -> list[Comanda]:
    limite = datetime.now(UTC) - timedelta(days=settings.RETENCAO_CLIENTE_DIAS)
    return (
        db.query(Comanda)
        .filter(Comanda.status != "ABERTA")
        .filter(Comanda.aberta_em < limite)
        .filter(or_(Comanda.cliente != MARCA_ANONIMA, Comanda.telefone.isnot(None)))
        .all()
    )

def aplicar_retencao(db: Session) -> int:
    return anonimizar(comandas_vencidas(db))
