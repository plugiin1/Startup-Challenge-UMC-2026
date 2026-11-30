import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Download, Eraser, Search, ShieldCheck, Timer } from 'lucide-react'
import { api } from '../services/api'
import { brl, fadeUp, Modal, Spinner } from '../lib/ui'

const quando = (iso) => new Date(iso).toLocaleDateString('pt-BR')

export default function Privacidade() {
  const [termo, setTermo] = useState('')
  const [buscou, setBuscou] = useState(false)
  const [comandas, setComandas] = useState([])
  const [retencao, setRetencao] = useState(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [confirmando, setConfirmando] = useState(false)

  const carregarRetencao = () => api.retencao().then(setRetencao).catch(() => {})

  useEffect(() => {
    carregarRetencao()
  }, [])

  const buscar = async (e) => {
    e?.preventDefault()
    if (termo.trim().length < 3) return
    setOcupado(true)
    setErro('')
    setAviso('')
    try {
      setComandas(await api.buscarCliente(termo.trim()))
      setBuscou(true)
    } catch (err) {
      setErro(err.message)
    } finally {
      setOcupado(false)
    }
  }

  const exportar = async () => {
    setOcupado(true)
    setErro('')
    try {
      const dados = await api.exportarCliente(termo.trim())
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }),
      )
      const link = document.createElement('a')
      link.href = url
      link.download = `dados-${termo.trim().toLowerCase().replace(/\s+/g, '-')}.json`
      link.click()
      URL.revokeObjectURL(url)
      setAviso('Arquivo gerado. Entregue ao titular e guarde o comprovante do pedido.')
    } catch (err) {
      setErro(err.message)
    } finally {
      setOcupado(false)
    }
  }

  const anonimizar = async () => {
    setOcupado(true)
    setErro('')
    try {
      const r = await api.anonimizarCliente(termo.trim())
      setComandas([])
      setConfirmando(false)
      setAviso(`${r.anonimizadas} ${r.anonimizadas === 1 ? 'comanda teve' : 'comandas tiveram'} nome e telefone removidos. As vendas continuam nos relatórios.`)
    } catch (err) {
      setErro(err.message)
    } finally {
      setOcupado(false)
    }
  }

  const limparAntigas = async () => {
    setOcupado(true)
    setErro('')
    try {
      const r = await api.aplicarRetencao()
      setAviso(`${r.anonimizadas} ${r.anonimizadas === 1 ? 'comanda antiga foi anonimizada' : 'comandas antigas foram anonimizadas'}.`)
      await carregarRetencao()
    } catch (err) {
      setErro(err.message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div>
      <div className="page-head">
        <div className="eyebrow">Gerência</div>
        <h1>Dados e privacidade</h1>
        <p>Atenda aos pedidos dos clientes sobre os dados deles e acompanhe o prazo de guarda, como manda a LGPD.</p>
      </div>

      {erro && <p className="form-msg-erro" style={{ marginBottom: 16 }}>{erro}</p>}
      {aviso && <p className="form-msg-ok" style={{ marginBottom: 16 }}>{aviso}</p>}

      <div className="grid grid-2">
        <motion.section className="glass glass-pad privacidade-centro" {...fadeUp}>
          <div className="card-title" style={{ justifyContent: 'center' }}>
            <span className="ico"><ShieldCheck /></span>
            <h3>Pedido de um cliente</h3>
          </div>
          <p className="muted" style={{ fontSize: 13.5, marginBottom: 18 }}>
            Busque pelo nome ou telefone que foi usado na comanda. Com isso você entrega os dados
            dele ou apaga o que identifica a pessoa.
          </p>

          <form className="privacidade-busca" onSubmit={buscar}>
            <span className="busca">
              <Search size={18} />
              <input
                placeholder="Nome ou telefone do cliente"
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
              />
            </span>
            <button className="btn btn-primary btn-lg" disabled={ocupado || termo.trim().length < 3}>
              <Search size={17} /> Buscar cliente
            </button>
          </form>

          {buscou && comandas.length === 0 && (
            <p className="muted" style={{ fontSize: 13.5, marginTop: 16 }}>
              Nenhuma comanda encontrada com esse nome ou telefone.
            </p>
          )}

          {comandas.length > 0 && (
            <>
              <div className="previa-list" style={{ margin: '18px 0 14px', textAlign: 'left' }}>
                {comandas.slice(0, 8).map((c) => (
                  <div className="previa-row" key={c.id}>
                    <span>
                      {c.cliente}
                      {c.telefone ? <span className="muted"> · {c.telefone}</span> : null}
                    </span>
                    <span className="muted mono" style={{ fontSize: 12 }}>
                      {quando(c.aberta_em)} · {brl(c.total)}
                    </span>
                  </div>
                ))}
                {comandas.length > 8 && (
                  <p className="muted" style={{ fontSize: 12.5 }}>e mais {comandas.length - 8}.</p>
                )}
              </div>

              <div className="row" style={{ gap: 8, justifyContent: 'center' }}>
                <button className="btn btn-sm" onClick={exportar} disabled={ocupado}>
                  <Download size={15} /> Entregar os dados
                </button>
                <button className="btn btn-sm btn-danger" onClick={() => setConfirmando(true)} disabled={ocupado}>
                  <Eraser size={15} /> Apagar os dados
                </button>
              </div>
            </>
          )}
        </motion.section>

        <motion.section className="glass glass-pad" {...fadeUp}>
          <div className="card-title">
            <span className="ico"><Timer /></span>
            <h3>Prazo de guarda</h3>
          </div>

          {retencao ? (
            <>
              <p style={{ fontSize: 14, marginBottom: 12 }}>
                Nome e telefone de comandas encerradas são apagados depois de{' '}
                <b>{retencao.dias} dias</b>. A venda, o valor e os itens continuam nos relatórios,
                sem identificar ninguém.
              </p>
              <div className={`previa-row ${retencao.pendentes > 0 ? 'falta' : ''}`}>
                <span>Comandas passadas do prazo</span>
                <b className="mono">{retencao.pendentes}</b>
              </div>
              <p className="muted" style={{ fontSize: 12.5, margin: '12px 0' }}>
                A limpeza roda sozinha toda vez que o caixa é aberto. O botão abaixo força agora.
              </p>
              <button className="btn btn-block" onClick={limparAntigas} disabled={ocupado || retencao.pendentes === 0}>
                {ocupado ? <Spinner /> : 'Limpar agora'}
              </button>
            </>
          ) : (
            <Spinner className="dark" />
          )}
        </motion.section>
      </div>

      <Modal
        open={confirmando}
        onClose={() => !ocupado && setConfirmando(false)}
        title="Apagar os dados do cliente"
        subtitle={`${comandas.length} ${comandas.length === 1 ? 'comanda' : 'comandas'} de "${termo}"`}
      >
        <div className="stack">
          <p style={{ fontSize: 14 }}>
            O nome e o telefone saem de vez, sem como recuperar. O que foi vendido continua
            registrado, porque a nota e a contabilidade exigem isso.
          </p>
          <p className="muted" style={{ fontSize: 12.5 }}>
            Esta ação fica guardada nos Logs, com seu nome e a data.
          </p>
          <button className="btn btn-danger btn-block btn-lg" onClick={anonimizar} disabled={ocupado}>
            {ocupado ? <Spinner /> : 'Apagar os dados'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
