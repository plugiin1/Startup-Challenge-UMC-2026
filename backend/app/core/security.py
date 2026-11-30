from datetime import UTC, datetime, timedelta

import bcrypt
import jwt

from app.config import settings

HASH_FALSO = bcrypt.hashpw(b"comparacao-de-tempo-constante", bcrypt.gensalt()).decode()

def hash_senha(senha: str) -> str:
    return bcrypt.hashpw(senha.encode(), bcrypt.gensalt()).decode()

def gastar_tempo_de_verificacao() -> None:
    bcrypt.checkpw(b"senha-inexistente", HASH_FALSO.encode())

def verificar_senha(senha: str, senha_hash: str) -> bool:
    try:
        return bcrypt.checkpw(senha.encode(), senha_hash.encode())
    except ValueError:
        return False

def criar_token(usuario_id: int, perfil: str) -> str:
    agora = datetime.now(UTC)
    expira = agora + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {"sub": str(usuario_id), "perfil": perfil, "exp": expira, "iat": agora}
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)

def decodificar_token(token: str) -> dict:
    return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
