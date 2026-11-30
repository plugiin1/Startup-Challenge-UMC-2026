import os
import tempfile

_ARQUIVO = os.path.join(tempfile.gettempdir(), "casagohan-testes.db")

os.environ.setdefault("DATABASE_URL", f"sqlite:///{_ARQUIVO}")
os.environ.setdefault("JWT_SECRET", "segredo-de-teste")
os.environ.setdefault("CORS_ORIGINS", "http://localhost:5173")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import hash_senha
from app.database import Base, get_db
from app.main import app
from app.models import Categoria, FichaTecnica, Insumo, Produto, Usuario

SENHA_GERENTE = "gerente-teste"
SENHA_CAIXA = "caixa-teste"

@pytest.fixture
def sessao():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    Sessao = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    db = Sessao()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(engine)
        engine.dispose()

@pytest.fixture
def dados(sessao):
    sessao.add_all(
        [
            Usuario(
                nome="Gerente",
                email="gerente@casagohan.com",
                senha_hash=hash_senha(SENHA_GERENTE),
                perfil="GERENTE",
            ),
            Usuario(
                nome="Caixa",
                email="caixa@casagohan.com",
                senha_hash=hash_senha(SENHA_CAIXA),
                perfil="CAIXA",
            ),
        ]
    )

    buffet = Categoria(nome="Buffet")
    bebidas = Categoria(nome="Bebidas")
    sessao.add_all([buffet, bebidas])
    sessao.flush()

    arroz = Insumo(nome="Arroz", unidade="kg", qtd_atual=50, qtd_minima=15)
    alho = Insumo(nome="Alho", unidade="kg", qtd_atual=0.5, qtd_minima=1)
    lata = Insumo(nome="Refrigerante lata", unidade="un", qtd_atual=100, qtd_minima=24, ingrediente=False)
    sessao.add_all([arroz, alho, lata])
    sessao.flush()

    prato = Produto(nome="Buffet por quilo", preco=93, tipo="KG", categoria_id=buffet.id, ativo=True)
    marmitex = Produto(nome="Embalagem marmitex", preco=3, tipo="UNIDADE", categoria_id=buffet.id, ativo=True)
    refri = Produto(nome="Refrigerante lata", preco=7, tipo="UNIDADE", categoria_id=bebidas.id, ativo=True)
    arroz_buffet = Produto(
        nome="Arroz no buffet",
        preco=0,
        tipo="UNIDADE",
        categoria_id=buffet.id,
        ativo=False,
        baixa_ao_ativar=True,
    )
    alho_buffet = Produto(
        nome="Alho frito no buffet",
        preco=0,
        tipo="UNIDADE",
        categoria_id=buffet.id,
        ativo=False,
        baixa_ao_ativar=True,
    )
    sessao.add_all([prato, marmitex, refri, arroz_buffet, alho_buffet])
    sessao.flush()

    sessao.add_all(
        [
            FichaTecnica(produto_id=arroz_buffet.id, insumo_id=arroz.id, qtd_usada=5),
            FichaTecnica(produto_id=alho_buffet.id, insumo_id=alho.id, qtd_usada=3),
            FichaTecnica(produto_id=refri.id, insumo_id=lata.id, qtd_usada=1),
        ]
    )
    sessao.commit()

    return {
        "prato": prato.id,
        "marmitex": marmitex.id,
        "refri": refri.id,
        "arroz_buffet": arroz_buffet.id,
        "alho_buffet": alho_buffet.id,
        "arroz": arroz.id,
        "alho": alho.id,
        "lata": lata.id,
    }

@pytest.fixture
def cliente(sessao, dados):
    app.dependency_overrides[get_db] = lambda: sessao
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()

def _token(cliente, email, senha):
    resposta = cliente.post("/auth/login", data={"username": email, "password": senha})
    assert resposta.status_code == 200, resposta.text
    return {"Authorization": f"Bearer {resposta.json()['access_token']}"}

@pytest.fixture
def gerente(cliente):
    return _token(cliente, "gerente@casagohan.com", SENHA_GERENTE)

@pytest.fixture
def caixa(cliente):
    return _token(cliente, "caixa@casagohan.com", SENHA_CAIXA)

@pytest.fixture
def corpo_produto(cliente, gerente):
    def montar(produto_id, **alteracoes):
        produtos = cliente.get("/produtos?apenas_ativos=false", headers=gerente).json()
        produto = next(p for p in produtos if p["id"] == produto_id)
        corpo = {
            "nome": produto["nome"],
            "preco": produto["preco"],
            "tipo": produto["tipo"],
            "categoria_id": produto["categoria_id"],
            "ativo": produto["ativo"],
            "baixa_ao_ativar": produto["baixa_ao_ativar"],
        }
        corpo.update(alteracoes)
        return corpo

    return montar

@pytest.fixture
def insumos(cliente, gerente):
    def listar():
        return {i["nome"]: i for i in cliente.get("/estoque/insumos", headers=gerente).json()}

    return listar
