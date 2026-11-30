def test_ativar_prato_de_buffet_baixa_o_estoque(cliente, gerente, dados, corpo_produto, insumos):
    resposta = cliente.put(
        f"/produtos/{dados['arroz_buffet']}",
        json=corpo_produto(dados["arroz_buffet"], ativo=True),
        headers=gerente,
    )

    assert resposta.status_code == 200
    assert insumos()["Arroz"]["qtd_atual"] == 45

def test_ativar_sem_estoque_e_recusado(cliente, gerente, dados, corpo_produto, insumos):
    resposta = cliente.put(
        f"/produtos/{dados['alho_buffet']}",
        json=corpo_produto(dados["alho_buffet"], ativo=True),
        headers=gerente,
    )

    assert resposta.status_code == 409
    assert insumos()["Alho"]["qtd_atual"] == 0.5

def test_desativar_prato_nao_devolve_ao_estoque(cliente, gerente, dados, corpo_produto, insumos):
    cliente.put(
        f"/produtos/{dados['arroz_buffet']}",
        json=corpo_produto(dados["arroz_buffet"], ativo=True),
        headers=gerente,
    )
    cliente.put(
        f"/produtos/{dados['arroz_buffet']}",
        json=corpo_produto(dados["arroz_buffet"], ativo=False),
        headers=gerente,
    )

    assert insumos()["Arroz"]["qtd_atual"] == 45

def test_item_fixo_nao_pode_ser_excluido_nem_desativado(cliente, gerente, dados, corpo_produto):
    exclusao = cliente.delete(f"/produtos/{dados['marmitex']}", headers=gerente)
    desativacao = cliente.put(
        f"/produtos/{dados['prato']}",
        json=corpo_produto(dados["prato"], ativo=False),
        headers=gerente,
    )

    assert exclusao.status_code == 409
    assert desativacao.json()["ativo"] is True
