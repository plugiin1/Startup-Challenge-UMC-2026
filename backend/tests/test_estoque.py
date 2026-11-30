def test_saida_maior_que_o_estoque_e_recusada(cliente, gerente, dados, insumos):
    resposta = cliente.post(
        "/estoque/movimentos",
        json={"insumo_id": dados["arroz"], "tipo": "SAIDA", "qtd": 999},
        headers=gerente,
    )

    assert resposta.status_code == 400
    assert insumos()["Arroz"]["qtd_atual"] == 50

def test_saida_dentro_do_estoque_passa(cliente, gerente, dados, insumos):
    resposta = cliente.post(
        "/estoque/movimentos",
        json={"insumo_id": dados["arroz"], "tipo": "SAIDA", "qtd": 10},
        headers=gerente,
    )

    assert resposta.status_code == 201
    assert insumos()["Arroz"]["qtd_atual"] == 40

def test_alerta_lista_quem_esta_abaixo_do_minimo(cliente, gerente):
    nomes = [i["nome"] for i in cliente.get("/estoque/alertas", headers=gerente).json()]

    assert "Alho" in nomes
    assert "Arroz" not in nomes
