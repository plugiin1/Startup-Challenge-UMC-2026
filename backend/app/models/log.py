from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

ACOES = (
    "LOGIN",
    "LOGIN_FALHOU",
    "SENHA_TROCADA",
    "USUARIO_CRIADO",
    "USUARIO_ALTERADO",
    "USUARIO_EXCLUIDO",
    "PRODUTO_CRIADO",
    "PRODUTO_ALTERADO",
    "PRODUTO_EXCLUIDO",
    "ESTOQUE_MOVIMENTADO",
    "INSUMO_EXCLUIDO",
    "COMANDA_ABERTA",
    "COMANDA_FECHADA",
    "COMANDA_CANCELADA",
    "CAIXA_ABERTO",
    "CAIXA_FECHADO",
    "DADOS_EXPORTADOS",
    "DADOS_ANONIMIZADOS",
)

class Log(Base):
    __tablename__ = "logs"

    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id", ondelete="SET NULL"))
    usuario_nome: Mapped[str] = mapped_column(String(120), default="sistema")
    acao: Mapped[str] = mapped_column(String(40), index=True)
    entidade: Mapped[str | None] = mapped_column(String(40))
    entidade_id: Mapped[str | None] = mapped_column(String(40))
    detalhe: Mapped[str | None] = mapped_column(String(300))
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )
