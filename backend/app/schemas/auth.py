from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

Perfil = Literal["GERENTE", "CAIXA"]
PerfilNovo = Literal["CAIXA"]

class LoginIn(BaseModel):
    email: EmailStr
    senha: str

class UsuarioIn(BaseModel):
    nome: str = Field(min_length=2, max_length=120)
    email: EmailStr
    senha: str = Field(min_length=6, max_length=72)
    perfil: PerfilNovo

class SenhaIn(BaseModel):
    senha: str = Field(min_length=6, max_length=72)

class MinhaSenhaIn(BaseModel):
    senha_atual: str = Field(min_length=1, max_length=72)
    senha: str = Field(min_length=6, max_length=72)

class UsuarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    email: EmailStr
    perfil: Perfil
    ativo: bool

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioOut
