import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ScrollText } from 'lucide-react'
import { api } from '../services/api'
import { Empty, fadeUp } from '../lib/ui'

const ACOES = [
  { id: '', nome: 'Todas as ações' },
  { id: 'LOGIN', nome: 'Entradas no sistema' },
  { id: 'LOGIN_FALHOU', nome: 'Tentativas que falharam' },
  { id: 'SENHA_TROCADA', nome: 'Trocas de senha' },
  { id: 'USUARIO_CRIADO', nome: 'Usuários criados' },
  { id: 'USUARIO_ALTERADO', nome: 'Usuários alterados' },
  { id: 'USUARIO_EXCLUIDO', nome: 'Usuários excluídos' },
  { id: 'PRODUTO_CRIADO', nome: 'Produtos criados' },
  { id: 'PRODUTO_ALTERADO', nome: 'Produtos alterados' },
  { id: 'PRODUTO_EXCLUIDO', nome: 'Produtos excluídos' },
  { id: 'ESTOQUE_MOVIMENTADO', nome: 'Movimentos de estoque' },
  { id: 'INSUMO_EXCLUIDO', nome: 'Insumos excluídos' },
  { id: 'COMANDA_FECHADA', nome: 'Comandas fechadas' },
  { id: 'COMANDA_CANCELADA', nome: 'Comandas canceladas' },
  { id: 'CAIXA_ABERTO', nome: 'Caixas abertos' },
  { id: 'CAIXA_FECHADO', nome: 'Caixas fechados' },
  { id: 'DADOS_EXPORTADOS', nome: 'Dados exportados' },
  { id: 'DADOS_ANONIMIZADOS', nome: 'Dados anonimizados' },
]

const PERIODOS = [
  { id: 1, nome: 'Hoje' },
  { id: 7, nome: '7 dias' },
  { id: 30, nome: '30 dias' },
  { id: 90, nome: '90 dias' },
]

const TOM = {
  LOGIN_FALHOU: 'danger',
  USUARIO_EXCLUIDO: 'danger',
  PRODUTO_EXCLUIDO: 'danger',
  INSUMO_EXCLUIDO: 'danger',
  COMANDA_CANCELADA: 'danger',
  DADOS_ANONIMIZADOS: 'warn',
  DADOS_EXPORTADOS: 'warn',
  SENHA_TROCADA: 'warn',
  LOGIN: 'ok',
  COMANDA_FECHADA: 'ok',
  CAIXA_ABERTO: 'info',
  CAIXA_FECHADO: 'info',
}

const quando = (iso) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

export default function Registros() {
  const [logs, setLogs] = useState([])
  const [acao, setAcao] = useState('')
  const [dias, setDias] = useState(7)
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    try {
      setLogs(await api.logs({ acao, dias }))
      setErro('')
    } catch (e) {
      setErro(e.message)
    }
  }, [acao, dias])

  useEffect(() => {
    carregar()
  }, [carregar])

  return (
    <div>
      <div className="page-head">
        <div className="eyebrow">Gerência</div>
        <h1>Registros</h1>
        <p>Quem fez o quê e quando, nas operações que mexem em dinheiro, estoque, acesso e dados pessoais.</p>
      </div>

      {erro && <p className="form-msg-erro" style={{ marginBottom: 16 }}>{erro}</p>}

      <div className="cardapio-bar">
        <label className="field" style={{ flex: '1 1 240px' }}>
          Ação
          <select value={acao} onChange={(e) => setAcao(e.target.value)}>
            {ACOES.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
        </label>
        <div className="filtros">
          {PERIODOS.map((p) => (
            <button key={p.id} className={`filtro ${dias === p.id ? 'on' : ''}`} onClick={() => setDias(p.id)}>
              {p.nome}
            </button>
          ))}
        </div>
      </div>

      <p className="muted" style={{ fontSize: 13, margin: '14px 0 18px' }}>
        {logs.length} {logs.length === 1 ? 'registro' : 'registros'} no período
      </p>

      <motion.section className="glass glass-pad" {...fadeUp}>
        {logs.length === 0 ? (
          <Empty icon={ScrollText}>Nada registrado neste período.</Empty>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Quem</th>
                  <th>O que</th>
                  <th>Detalhe</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="mono muted" style={{ whiteSpace: 'nowrap' }}>{quando(l.criado_em)}</td>
                    <td>{l.usuario_nome}</td>
                    <td>
                      <span className={`chip ${TOM[l.acao] || 'neutral'}`}>
                        <span className="chip-dot" />
                        {(ACOES.find((a) => a.id === l.acao)?.nome || l.acao).toLowerCase()}
                      </span>
                    </td>
                    <td className="muted">{l.detalhe || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.section>

      <p className="muted" style={{ fontSize: 12.5, marginTop: 14 }}>
        Os registros são mantidos para prestação de contas e segurança, conforme a LGPD, e não podem ser
        apagados pela aplicação.
      </p>
    </div>
  )
}
