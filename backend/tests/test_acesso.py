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
