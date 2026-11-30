import pytest

@pytest.fixture
def comanda_do_cliente(cliente, caixa, dados):
    cliente.post("/caixa/abrir", json={"valor_inicial": 100}, headers=caixa)
    comanda_id = cliente.post(
        "/comandas",
        json={"cliente": "Maria Souza", "telefone": "11988887777"},
        headers=caixa,
    ).json()["id"]
    cliente.post(
        f"/comandas/{comanda_id}/itens",
        json={"produto_id": dados["refri"], "qtd": 1},
        headers=caixa,
    )
    return comanda_id

def test_log_registra_quem_fez_e_quando(cliente, gerente, caixa, dados):
    cliente.post(
        "/estoque/movimentos",
        json={"insumo_id": dados["arroz"], "tipo": "ENTRADA", "qtd": 10},
        headers=gerente,
    )

    logs = cliente.get("/logs", headers=gerente).json()
    acoes = [l["acao"] for l in logs]
    movimento = next(l for l in logs if l["acao"] == "ESTOQUE_MOVIMENTADO")

    assert "LOGIN" in acoes
    assert movimento["usuario_nome"] == "Gerente"
    assert "Arroz" in movimento["detalhe"]
    assert movimento["criado_em"]

def test_tentativa_de_login_falha_fica_registrada(cliente, gerente):
    cliente.post("/auth/login", data={"username": "caixa@casagohan.com", "password": "errada"})

    acoes = [l["acao"] for l in cliente.get("/logs", headers=gerente).json()]
    assert "LOGIN_FALHOU" in acoes

def test_caixa_nao_ve_os_logs(cliente, caixa):
    assert cliente.get("/logs", headers=caixa).status_code == 403

def test_titular_pode_pedir_seus_dados(cliente, gerente, comanda_do_cliente):
    export = cliente.get("/privacidade/clientes/exportar?termo=Maria", headers=gerente).json()

    assert len(export["comandas"]) == 1
    assert export["comandas"][0]["telefone"] == "11988887777"
    assert export["comandas"][0]["itens"][0]["produto"] == "Refrigerante lata"

def test_anonimizar_remove_nome_e_telefone_e_mantem_a_venda(cliente, gerente, caixa, comanda_do_cliente):
    resposta = cliente.post("/privacidade/clientes/anonimizar?termo=Maria", headers=gerente)

    assert resposta.json()["anonimizadas"] == 1
    comanda = cliente.get(f"/comandas/{comanda_do_cliente}", headers=caixa).json()
    assert comanda["cliente"] == "[dados removidos]"
    assert comanda["telefone"] is None
    assert comanda["total"] == 7.0

def test_anonimizacao_fica_registrada_no_log(cliente, gerente, comanda_do_cliente):
    cliente.post("/privacidade/clientes/anonimizar?termo=Maria", headers=gerente)

    acoes = [l["acao"] for l in cliente.get("/logs", headers=gerente).json()]
    assert "DADOS_ANONIMIZADOS" in acoes

def test_busca_nao_devolve_quem_ja_foi_anonimizado(cliente, gerente, comanda_do_cliente):
    cliente.post("/privacidade/clientes/anonimizar?termo=Maria", headers=gerente)

    assert cliente.get("/privacidade/clientes?termo=Maria", headers=gerente).json() == []

def test_retencao_informa_o_prazo(cliente, gerente):
    retencao = cliente.get("/privacidade/retencao", headers=gerente).json()

    assert retencao["dias"] == 90
    assert retencao["pendentes"] == 0

def test_retencao_anonimiza_comanda_antiga(cliente, gerente, caixa, sessao, comanda_do_cliente):
    from datetime import UTC, datetime, timedelta

    from app.models import Comanda

    comanda = sessao.get(Comanda, comanda_do_cliente)
    comanda.status = "FECHADA"
    comanda.aberta_em = datetime.now(UTC) - timedelta(days=200)
    sessao.commit()

    assert cliente.get("/privacidade/retencao", headers=gerente).json()["pendentes"] == 1
    assert cliente.post("/privacidade/retencao", headers=gerente).json()["anonimizadas"] == 1
    assert cliente.get("/privacidade/retencao", headers=gerente).json()["pendentes"] == 0
