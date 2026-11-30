from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import exigir_perfil, usuario_atual
from app.database import get_db
from app.models import Categoria, ItemComanda, Produto, Usuario
from app.schemas import (
    CategoriaIn,
    CategoriaOut,
    PreviaAtivacaoOut,
    ProdutoIn,
    ProdutoOut,
)
from app.services import estoque_service, log_service
from app.services.estoque_service import EstoqueInsuficiente

def _erro_de_estoque(produto, erro: EstoqueInsuficiente) -> HTTPException:
    partes = [
        f"{f['nome']} (precisa de {f['qtd_necessaria']:g} {f['unidade']}, tem {f['qtd_atual']:g})"
        for f in erro.faltantes
    ]
    return HTTPException(
        status.HTTP_409_CONFLICT,
        f"Nao da pra ativar {produto.nome}: falta estoque de " + "; ".join(partes),
    )

router = APIRouter(prefix="/produtos", tags=["cardapio"])

@router.get("/categorias", response_model=list[CategoriaOut])
def listar_categorias(
    db: Session = Depends(get_db),
    _: Usuario = Depends(usuario_atual),
) -> list[Categoria]:
    return db.query(Categoria).order_by(Categoria.nome).all()

@router.post("/categorias", response_model=CategoriaOut, status_code=status.HTTP_201_CREATED)
def criar_categoria(
    dados: CategoriaIn,
    db: Session = Depends(get_db),
    _: Usuario = Depends(exigir_perfil("GERENTE")),
) -> Categoria:
    categoria = Categoria(nome=dados.nome)
    db.add(categoria)
    db.commit()
    db.refresh(categoria)
    return categoria

@router.get("", response_model=list[ProdutoOut])
def listar_produtos(
    apenas_ativos: bool = True,
    db: Session = Depends(get_db),
    _: Usuario = Depends(usuario_atual),
) -> list[Produto]:
    query = db.query(Produto)
    if apenas_ativos:
        query = query.filter(Produto.ativo.is_(True))
    return query.order_by(Produto.nome).all()

@router.post("", response_model=ProdutoOut, status_code=status.HTTP_201_CREATED)
def criar_produto(
    dados: ProdutoIn,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(exigir_perfil("GERENTE")),
) -> Produto:
    produto = Produto(**dados.model_dump())
    db.add(produto)
    db.flush()
    log_service.registrar(db, usuario, "PRODUTO_CRIADO", "produto", produto.id, produto.nome)
    if produto.ativo and produto.baixa_ao_ativar:
        try:
            estoque_service.enviar_ao_buffet(db, produto, usuario.id)
        except EstoqueInsuficiente as erro:
            db.rollback()
            raise _erro_de_estoque(produto, erro) from erro
    db.commit()
    db.refresh(produto)
    return produto

@router.put("/{produto_id}", response_model=ProdutoOut)
def atualizar_produto(
    produto_id: int,
    dados: ProdutoIn,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(exigir_perfil("GERENTE")),
) -> Produto:
    produto = db.get(Produto, produto_id)
    if produto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Produto nao encontrado")

    estava_ativo = produto.ativo
    preco_antes = produto.preco
    era_essencial = produto.essencial
    vai_ao_buffet = dados.baixa_ao_ativar and dados.ativo and not estava_ativo

    if vai_ao_buffet:
        previa = estoque_service.previa_do_buffet(db, produto)
        faltantes = [i for i in previa if not i["suficiente"]]
        if faltantes:
            raise _erro_de_estoque(produto, EstoqueInsuficiente(faltantes))

    for campo, valor in dados.model_dump().items():
        setattr(produto, campo, valor)

    if era_essencial or produto.essencial:
        produto.ativo = True

    if vai_ao_buffet:
        estoque_service.enviar_ao_buffet(db, produto, usuario.id)

    mudancas = []
    if float(preco_antes) != float(produto.preco):
        mudancas.append(f"preco {preco_antes} para {produto.preco}")
    if estava_ativo != produto.ativo:
        mudancas.append("ativado" if produto.ativo else "desativado")
    log_service.registrar(
        db, usuario, "PRODUTO_ALTERADO", "produto", produto.id,
        f"{produto.nome}: {', '.join(mudancas)}" if mudancas else produto.nome,
    )
    db.commit()
    db.refresh(produto)
    return produto

@router.delete("/{produto_id}", status_code=status.HTTP_204_NO_CONTENT)
def excluir_produto(
    produto_id: int,
    db: Session = Depends(get_db),
    _: Usuario = Depends(exigir_perfil("GERENTE")),
) -> None:
    produto = db.get(Produto, produto_id)
    if produto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Produto nao encontrado")

    if produto.essencial:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"{produto.nome} e um item fixo do cardapio e nao pode ser excluido. "
            "Edite o preco quando tiver promocao.",
        )

    tem_vendas = (
        db.query(ItemComanda.id).filter(ItemComanda.produto_id == produto_id).first()
        is not None
    )
    if tem_vendas:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Este produto ja tem vendas registradas. Desative-o para tira-lo do cardapio sem perder os relatorios.",
        )

    log_service.registrar(db, _, "PRODUTO_EXCLUIDO", "produto", produto.id, produto.nome)
    db.delete(produto)
    db.commit()

@router.get("/{produto_id}/previa-ativacao", response_model=PreviaAtivacaoOut)
def previa_de_ativacao(
    produto_id: int,
    db: Session = Depends(get_db),
    _: Usuario = Depends(exigir_perfil("GERENTE", "CAIXA")),
) -> PreviaAtivacaoOut:
    produto = db.get(Produto, produto_id)
    if produto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Produto nao encontrado")

    itens = estoque_service.previa_do_buffet(db, produto)
    return PreviaAtivacaoOut(
        produto_id=produto.id,
        produto_nome=produto.nome,
        buffet=bool(produto.baixa_ao_ativar),
        pode_ativar=all(i["suficiente"] for i in itens),
        itens=itens,
    )
