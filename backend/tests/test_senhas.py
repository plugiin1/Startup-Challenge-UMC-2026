import pytest

from app.core.senhas import motivo_de_recusa
from tests.conftest import SENHA_CAIXA

@pytest.mark.parametrize(
    "senha",
    ["12345678", "senha123", "password", "aaaaaaaa", "12345", "casagohan2026", "gohan1234"],
)
def test_senhas_obvias_sao_recusadas(senha):
    assert motivo_de_recusa(senha) is not None

@pytest.mark.parametrize("senha", ["trem-azul-42", "PratoQuente9", "arroz.feijao.77"])
def test_senhas_boas_passam(senha):
    assert motivo_de_recusa(senha) is None

def test_senha_nao_pode_ter_o_proprio_email():
    assert motivo_de_recusa("mariana-2026", "mariana@casagohan.com") is not None

def test_api_recusa_senha_fraca_ao_criar_usuario(cliente, gerente):
    resposta = cliente.post(
        "/auth/usuarios",
        json={"nome": "Novo", "email": "novo@casagohan.com", "senha": "12345678", "perfil": "CAIXA"},
        headers=gerente,
    )

    assert resposta.status_code == 422
    assert resposta.json()["detail"]["code"] == "SENHA_FRACA"

def test_api_recusa_senha_fraca_na_troca(cliente, caixa):
    resposta = cliente.patch(
        "/auth/me/senha",
        json={"senha_atual": SENHA_CAIXA, "senha": "senha123"},
        headers=caixa,
    )

    assert resposta.status_code == 422
    assert resposta.json()["detail"]["code"] == "SENHA_FRACA"

def test_api_aceita_senha_boa_na_troca(cliente, caixa):
    assert cliente.patch(
        "/auth/me/senha",
        json={"senha_atual": SENHA_CAIXA, "senha": "panela-de-ferro-7"},
        headers=caixa,
    ).status_code == 200
