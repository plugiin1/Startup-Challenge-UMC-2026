from sqlalchemy.orm import Session

from app.models import Log

def registrar(
    db: Session,
    usuario,
    acao: str,
    entidade: str | None = None,
    entidade_id: str | int | None = None,
    detalhe: str | None = None,
) -> None:
    db.add(
        Log(
            usuario_id=getattr(usuario, "id", None),
            usuario_nome=getattr(usuario, "nome", None) or "sistema",
            acao=acao,
            entidade=entidade,
            entidade_id=str(entidade_id) if entidade_id is not None else None,
            detalhe=detalhe[:300] if detalhe else None,
        )
    )
