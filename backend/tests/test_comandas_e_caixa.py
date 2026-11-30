import pytest

@pytest.fixture
def comanda_com_prato(cliente, caixa, dados):
    cliente.post("/caixa/abrir", json={"valor_inicial": 100}, headers=caixa)
    comanda_id = cliente.post("/comandas", json={"cliente": "Henrique"}, headers=caixa).json()["id"]
    cliente.post(
        f"/comandas/{comanda_id}/itens",
        json={"produto_id": dados["prato"], "peso_kg": 0.95},
        headers=caixa,
    )
    cliente.post(
        f"/comandas/{comanda_id}/itens",
        json={"produto_id": dados["refri"], "qtd": 1},
        headers=caixa,
    )
    return comanda_id

def test_abrir_caixa_desativa_so_o_buffet(cliente, caixa, gerente, dados, corpo_produto):
    cliente.put(
        f"/produtos/{dados['arroz_buffet']}",
        json=corpo_produto(dados["arroz_buffet"], ativo=True),
        headers=gerente,
    )

    cliente.post("/caixa/abrir", json={"valor_inicial": 100}, headers=caixa)

    produtos = {p["nome"]: p["ativo"] for p in cliente.get("/produtos?apenas_ativos=false", headers=caixa).json()}
    assert produtos["Arroz no buffet"] is False
    assert produtos["Refrigerante lata"] is True

def test_prato_por_quilo_cobra_pelo_peso(cliente, caixa, comanda_com_prato):
    comanda = cliente.get(f"/comandas/{comanda_com_prato}", headers=caixa).json()

    itens = {i["produto_nome"]: i for i in comanda["itens"]}
    assert itens["Buffet por quilo"]["subtotal"] == 88.35
    assert comanda["total"] == 95.35

def test_servidor_publico_desconta_so_o_prato(cliente, caixa, comanda_com_prato):
    resposta = cliente.post(
        f"/comandas/{comanda_com_prato}/fechar",
        json={"pagamentos": [{"forma": "PIX", "valor": 77.68}], "servidor_publico": True},
        headers=caixa,
    )

    assert resposta.status_code == 200
    assert resposta.json()["desconto"] == 17.67
    assert resposta.json()["total"] == 77.68

def test_pagamento_precisa_bater_com_o_total(cliente, caixa, comanda_com_prato):
    resposta = cliente.post(
        f"/comandas/{comanda_com_prato}/fechar",
        json={"pagamentos": [{"forma": "PIX", "valor": 95.35}], "servidor_publico": True},
        headers=caixa,
    )

    assert resposta.status_code == 422

def test_fechamento_do_caixa_calcula_a_diferenca(cliente, caixa, comanda_com_prato):
    cliente.post(
        f"/comandas/{comanda_com_prato}/fechar",
        json={"pagamentos": [{"forma": "DINHEIRO", "valor": 95.35}]},
        headers=caixa,
    )

    relatorio = cliente.post(
        "/caixa/fechar",
        json={"valor_contado": 190, "valor_maquininhas": 0, "observacao": None},
        headers=caixa,
    ).json()

    assert relatorio["dinheiro_esperado"] == 195.35
    assert relatorio["diferenca_dinheiro"] == -5.35
