from tests.conftest import SENHA_CAIXA

def test_login_com_senha_errada_falha(cliente):
    resposta = cliente.post(
        "/auth/login",
        data={"username": "gerente@casagohan.com", "password": "senha-errada"},
    )

    assert resposta.status_code == 401

def test_caixa_nao_entra_na_area_do_gerente(cliente, caixa):
    assert cliente.get("/auth/usuarios", headers=caixa).status_code == 403

def test_cada_um_troca_a_propria_senha(cliente, caixa):
    errada = cliente.patch(
        "/auth/me/senha",
        json={"senha_atual": "chute", "senha": "outra-senha"},
        headers=caixa,
    )
    certa = cliente.patch(
        "/auth/me/senha",
        json={"senha_atual": SENHA_CAIXA, "senha": "nova-senha-boa"},
        headers=caixa,
    )

    assert errada.status_code == 400
    assert certa.status_code == 200
    assert cliente.post(
        "/auth/login",
        data={"username": "caixa@casagohan.com", "password": "nova-senha-boa"},
    ).status_code == 200

def test_unico_gerente_nao_pode_excluir_a_propria_conta(cliente, gerente):
    resposta = cliente.delete("/auth/me", headers=gerente)

    assert resposta.status_code == 409
    assert resposta.json()["detail"]["code"] == "UNICO_GERENTE"
    assert cliente.get("/auth/me", headers=gerente).status_code == 200

def test_caixa_pode_excluir_a_propria_conta(cliente, caixa):
    assert cliente.delete("/auth/me", headers=caixa).status_code == 204
    assert cliente.post(
        "/auth/login",
        data={"username": "caixa@casagohan.com", "password": SENHA_CAIXA},
    ).status_code == 401

def test_gerente_pode_sair_quando_existe_outro(cliente, gerente, sessao):
    from app.core.security import hash_senha
    from app.models import Usuario

    sessao.add(
        Usuario(
            nome="Outro gerente",
            email="outro@casagohan.com",
            senha_hash=hash_senha("outra-senha"),
            perfil="GERENTE",
        )
    )
    sessao.commit()

    assert cliente.delete("/auth/me", headers=gerente).status_code == 204
