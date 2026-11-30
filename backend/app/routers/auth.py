from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.deps import exigir_perfil, usuario_atual
from app.core.senhas import motivo_de_recusa
from app.core.security import (
    criar_token,
    gastar_tempo_de_verificacao,
    hash_senha,
    verificar_senha,
)
from app.database import get_db
from app.models import Caixa, Comanda, MovEstoque, Usuario
from app.services import log_service, seguranca_service
from app.schemas import MinhaSenhaIn, SenhaIn, TokenOut, UsuarioIn, UsuarioOut

router = APIRouter(prefix="/auth", tags=["auth"])

def _conferir_senha(senha: str, email: str | None = None) -> None:
    motivo = motivo_de_recusa(senha, email)
    if motivo:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            {"code": "SENHA_FRACA", "mensagem": motivo},
        )

def _autenticar(db: Session, email: str, senha: str) -> Usuario:
    email = email.strip().lower()

    if seguranca_service.login_bloqueado(db, email):
        espera = seguranca_service.minutos_de_espera(db, email)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "code": "MUITAS_TENTATIVAS",
                "mensagem": f"Muitas tentativas seguidas. Espere {espera} minutos e tente de novo.",
            },
            headers={"Retry-After": str(espera * 60)},
        )

    usuario = db.query(Usuario).filter(Usuario.email == email).first()
    if usuario is None:
        gastar_tempo_de_verificacao()

    if usuario is None or not usuario.ativo or not verificar_senha(senha, usuario.senha_hash):
        log_service.registrar(db, usuario, "LOGIN_FALHOU", "login", email, f"tentativa com {email}")
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha invalidos",
        )
    return usuario

@router.post("/login", response_model=TokenOut)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)) -> TokenOut:
    usuario = _autenticar(db, form.username, form.password)
    log_service.registrar(db, usuario, "LOGIN", "login", usuario.email)
    db.commit()
    return TokenOut(
        access_token=criar_token(usuario.id, usuario.perfil),
        usuario=UsuarioOut.model_validate(usuario),
    )

@router.get("/me", response_model=UsuarioOut)
def me(usuario: Usuario = Depends(usuario_atual)) -> Usuario:
    return usuario

@router.patch("/me/senha", response_model=UsuarioOut)
def trocar_minha_senha(
    dados: MinhaSenhaIn,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(usuario_atual),
) -> Usuario:
    if not verificar_senha(dados.senha_atual, usuario.senha_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "A senha atual esta errada")
    if dados.senha == dados.senha_atual:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "A senha nova precisa ser diferente da atual")

    _conferir_senha(dados.senha, usuario.email)

    usuario.senha_hash = hash_senha(dados.senha)
    usuario.senha_alterada_em = datetime.now(UTC)
    log_service.registrar(db, usuario, "SENHA_TROCADA", "usuario", usuario.id, "trocou a propria senha")
    db.commit()
    db.refresh(usuario)
    return usuario

@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def excluir_minha_conta(
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(usuario_atual),
) -> None:
    if usuario.perfil == "GERENTE":
        outros = (
            db.query(Usuario)
            .filter(
                Usuario.perfil == "GERENTE",
                Usuario.ativo.is_(True),
                Usuario.id != usuario.id,
            )
            .count()
        )
        if outros == 0:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                {
                    "code": "UNICO_GERENTE",
                    "mensagem": "Voce e o unico gerente ativo do sistema.",
                },
            )

    log_service.registrar(db, usuario, "USUARIO_EXCLUIDO", "usuario", usuario.id, f"{usuario.email} excluiu a propria conta")
    db.query(Comanda).filter(Comanda.usuario_id == usuario.id).update(
        {Comanda.usuario_id: None}, synchronize_session=False
    )
    db.query(Caixa).filter(Caixa.usuario_id == usuario.id).update(
        {Caixa.usuario_id: None}, synchronize_session=False
    )
    db.query(MovEstoque).filter(MovEstoque.usuario_id == usuario.id).update(
        {MovEstoque.usuario_id: None}, synchronize_session=False
    )
    db.delete(usuario)
    db.commit()

@router.get("/usuarios", response_model=list[UsuarioOut])
def listar_usuarios(
    db: Session = Depends(get_db),
    _: Usuario = Depends(exigir_perfil("GERENTE")),
) -> list[Usuario]:
    return db.query(Usuario).order_by(Usuario.nome).all()

@router.post("/usuarios", response_model=UsuarioOut, status_code=status.HTTP_201_CREATED)
def criar_usuario(
    dados: UsuarioIn,
    db: Session = Depends(get_db),
    _: Usuario = Depends(exigir_perfil("GERENTE")),
) -> Usuario:
    email = dados.email.lower()
    if db.query(Usuario).filter(Usuario.email == email).first():
        raise HTTPException(status.HTTP_409_CONFLICT, "Ja existe um usuario com este e-mail")

    _conferir_senha(dados.senha, email)

    usuario = Usuario(
        nome=dados.nome,
        email=email,
        senha_hash=hash_senha(dados.senha),
        perfil=dados.perfil,
    )
    db.add(usuario)
    db.flush()
    log_service.registrar(db, _, "USUARIO_CRIADO", "usuario", usuario.id, f"{usuario.email} como {usuario.perfil}")
    db.commit()
    db.refresh(usuario)
    return usuario

@router.patch("/usuarios/{usuario_id}", response_model=UsuarioOut)
def alternar_usuario(
    usuario_id: int,
    db: Session = Depends(get_db),
    gerente: Usuario = Depends(exigir_perfil("GERENTE")),
) -> Usuario:
    alvo = db.get(Usuario, usuario_id)
    if alvo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Usuario nao encontrado")
    if alvo.id == gerente.id:
        raise HTTPException(status.HTTP_409_CONFLICT, "Voce nao pode desativar a si mesmo")
    alvo.ativo = not alvo.ativo
    log_service.registrar(
        db, gerente, "USUARIO_ALTERADO", "usuario", alvo.id,
        f"{alvo.email} {'ativado' if alvo.ativo else 'desativado'}",
    )
    db.commit()
    db.refresh(alvo)
    return alvo

@router.patch("/usuarios/{usuario_id}/senha", response_model=UsuarioOut)
def trocar_senha(
    usuario_id: int,
    dados: SenhaIn,
    db: Session = Depends(get_db),
    _: Usuario = Depends(exigir_perfil("GERENTE")),
) -> Usuario:
    alvo = db.get(Usuario, usuario_id)
    if alvo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Usuario nao encontrado")

    _conferir_senha(dados.senha, alvo.email)

    alvo.senha_hash = hash_senha(dados.senha)
    alvo.senha_alterada_em = datetime.now(UTC)
    log_service.registrar(db, _, "SENHA_TROCADA", "usuario", alvo.id, f"senha de {alvo.email} trocada pelo gerente")
    db.commit()
    db.refresh(alvo)
    return alvo

@router.delete("/usuarios/{usuario_id}", status_code=status.HTTP_204_NO_CONTENT)
def excluir_usuario(
    usuario_id: int,
    db: Session = Depends(get_db),
    gerente: Usuario = Depends(exigir_perfil("GERENTE")),
) -> None:
    alvo = db.get(Usuario, usuario_id)
    if alvo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Usuario nao encontrado")
    if alvo.id == gerente.id:
        raise HTTPException(status.HTTP_409_CONFLICT, "Voce nao pode excluir a si mesmo")

    db.query(Comanda).filter(Comanda.usuario_id == usuario_id).update(
        {Comanda.usuario_id: None}, synchronize_session=False
    )
    db.query(Caixa).filter(Caixa.usuario_id == usuario_id).update(
        {Caixa.usuario_id: None}, synchronize_session=False
    )
    db.query(MovEstoque).filter(MovEstoque.usuario_id == usuario_id).update(
        {MovEstoque.usuario_id: None}, synchronize_session=False
    )
    log_service.registrar(db, gerente, "USUARIO_EXCLUIDO", "usuario", alvo.id, alvo.email)
    db.delete(alvo)
    db.commit()
