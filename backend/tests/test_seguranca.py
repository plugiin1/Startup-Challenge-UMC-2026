from tests.conftest import SENHA_CAIXA

def errar(cliente, vezes=1):
    for _ in range(vezes):
        resposta = cliente.post(
            "/auth/login",
            data={"username": "caixa@casagohan.com", "password": "errada"},
        )
    return resposta

def test_bloqueia_depois_de_cinco_tentativas(cliente):
    for _ in range(5):
        assert errar(cliente).status_code == 401

    bloqueado = cliente.post(
        "/auth/login",
        data={"username": "caixa@casagohan.com", "password": SENHA_CAIXA},
    )
    assert bloqueado.status_code == 429
    assert bloqueado.json()["detail"]["code"] == "MUITAS_TENTATIVAS"
    assert "Retry-After" in bloqueado.headers

def test_quatro_tentativas_ainda_deixam_entrar(cliente):
    errar(cliente, 4)

    assert cliente.post(
        "/auth/login",
        data={"username": "caixa@casagohan.com", "password": SENHA_CAIXA},
    ).status_code == 200

def test_acerto_zera_o_contador(cliente):
    errar(cliente, 4)
    cliente.post("/auth/login", data={"username": "caixa@casagohan.com", "password": SENHA_CAIXA})
    errar(cliente, 4)

    assert cliente.post(
        "/auth/login",
        data={"username": "caixa@casagohan.com", "password": SENHA_CAIXA},
    ).status_code == 200

def test_bloqueio_e_por_conta_e_nao_derruba_as_outras(cliente, gerente):
    errar(cliente, 5)

    assert cliente.get("/auth/me", headers=gerente).status_code == 200

def test_trocar_a_senha_encerra_as_sessoes_antigas(cliente, caixa):
    assert cliente.get("/auth/me", headers=caixa).status_code == 200

    cliente.patch(
        "/auth/me/senha",
        json={"senha_atual": SENHA_CAIXA, "senha": "senha-nova-boa"},
        headers=caixa,
    )

    assert cliente.get("/auth/me", headers=caixa).status_code == 401

def test_gerente_trocando_a_senha_derruba_a_sessao_do_caixa(cliente, gerente, caixa):
    alvo = [u for u in cliente.get("/auth/usuarios", headers=gerente).json() if u["perfil"] == "CAIXA"][0]

    cliente.patch(f"/auth/usuarios/{alvo['id']}/senha", json={"senha": "trocada-pelo-chefe"}, headers=gerente)

    assert cliente.get("/auth/me", headers=caixa).status_code == 401

def test_senha_curta_e_recusada(cliente, gerente):
    resposta = cliente.post(
        "/auth/usuarios",
        json={"nome": "Novo", "email": "novo@casagohan.com", "senha": "1234567", "perfil": "CAIXA"},
        headers=gerente,
    )

    assert resposta.status_code == 422

def test_resposta_traz_os_cabecalhos_de_seguranca(cliente):
    cabecalhos = cliente.get("/health").headers

    assert cabecalhos["X-Content-Type-Options"] == "nosniff"
    assert cabecalhos["X-Frame-Options"] == "DENY"
    assert cabecalhos["Cache-Control"] == "no-store"
    assert "frame-ancestors 'none'" in cabecalhos["Content-Security-Policy"]
