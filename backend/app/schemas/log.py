from datetime import datetime

from pydantic import BaseModel, ConfigDict

class LogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    usuario_id: int | None
    usuario_nome: str
    acao: str
    entidade: str | None
    entidade_id: str | None
    detalhe: str | None
    criado_em: datetime

class ComandaDoClienteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    cliente: str | None
    telefone: str | None
    status: str
    aberta_em: datetime
    total: float

class RetencaoOut(BaseModel):
    dias: int
    pendentes: int

class AnonimizacaoOut(BaseModel):
    anonimizadas: int
