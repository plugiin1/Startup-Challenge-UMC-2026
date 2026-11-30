import { useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, KeyRound, Mail, ShieldCheck, Trash2, UserRound } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { fadeUp, Modal, Spinner } from '../lib/ui'

const DESCRICAO = {
  GERENTE: 'Acesso total: cardápio, estoque, caixa, relatórios e equipe.',
  CAIXA: 'Comandas, estoque, caixa e relatórios do dia.',
}

export default function Perfil() {
  const { usuario, sair } = useAuth()
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [repetida, setRepetida] = useState('')
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [erroExcluir, setErroExcluir] = useState('')

  const inicial = usuario.nome?.trim()?.[0]?.toUpperCase() || 'U'
  const iguais = nova === repetida
  const pronto = atual.length > 0 && nova.length >= 6 && iguais && nova !== atual

  const salvar = async (e) => {
    e.preventDefault()
    setSalvando(true)
    setErro('')
    setAviso('')
    try {
      await api.trocarMinhaSenha(atual, nova)
      setAtual('')
      setNova('')
      setRepetida('')
      setAviso('Senha trocada. Use a nova no próximo login.')
    } catch (err) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  const excluirConta = async () => {
    setExcluindo(true)
    setErroExcluir('')
    try {
      await api.excluirMinhaConta()
      sair()
    } catch (err) {
      setErroExcluir(err.message)
      setExcluindo(false)
    }
  }

  return (
    <div>
      <div className="page-head">
        <div className="eyebrow">Minha conta</div>
        <h1>Meu perfil</h1>
        <p>Seus dados de acesso ao sistema e a troca da sua senha.</p>
      </div>

      <div className="grid grid-2">
        <motion.section className="glass glass-pad" {...fadeUp}>
          <div className="perfil-topo">
            <div className="perfil-avatar">{inicial}</div>
            <div>
              <h3>{usuario.nome}</h3>
              <span className="chip info"><span className="chip-dot" />{usuario.perfil}</span>
            </div>
          </div>

          <ul className="perfil-dados">
            <li>
              <UserRound size={16} />
              <span>Nome</span>
              <b>{usuario.nome}</b>
            </li>
            <li>
              <Mail size={16} />
              <span>E-mail de acesso</span>
              <b>{usuario.email}</b>
            </li>
            <li>
              <ShieldCheck size={16} />
              <span>Perfil</span>
              <b>{usuario.perfil}</b>
            </li>
          </ul>

          <p className="muted" style={{ fontSize: 12.5, marginTop: 14 }}>
            {DESCRICAO[usuario.perfil]} Para mudar nome, e-mail ou perfil, fale com o gerente.
          </p>
        </motion.section>

        <motion.section className="glass glass-pad" {...fadeUp}>
          <div className="card-title">
            <span className="ico"><KeyRound /></span>
            <h3>Trocar minha senha</h3>
          </div>

          <form className="stack" onSubmit={salvar}>
            <label className="field">
              Senha atual
              <input type="password" value={atual} onChange={(e) => setAtual(e.target.value)} autoComplete="current-password" />
            </label>
            <label className="field">
              Nova senha (mínimo 6)
              <input type="password" value={nova} onChange={(e) => setNova(e.target.value)} autoComplete="new-password" />
            </label>
            <label className="field">
              Repita a nova senha
              <input type="password" value={repetida} onChange={(e) => setRepetida(e.target.value)} autoComplete="new-password" />
            </label>

            {repetida.length > 0 && !iguais && <p className="form-msg-erro">As duas senhas não são iguais.</p>}
            {nova.length >= 6 && nova === atual && <p className="form-msg-erro">A senha nova precisa ser diferente da atual.</p>}
            {erro && <p className="form-msg-erro">{erro}</p>}
            {aviso && <p className="form-msg-ok">{aviso}</p>}

            <button className="btn btn-primary btn-block" disabled={salvando || !pronto}>
              {salvando ? <Spinner /> : 'Salvar nova senha'}
            </button>
          </form>

          <p className="muted" style={{ fontSize: 12.5, marginTop: 12 }}>
            Sua sessão continua aberta depois da troca. A senha nova passa a valer no próximo login.
          </p>
        </motion.section>
      </div>

      <motion.section className="glass glass-pad zona-perigo" {...fadeUp}>
        <div className="card-title">
          <span className="ico"><AlertTriangle /></span>
          <h3>Excluir minha conta</h3>
        </div>
        <p>
          Você perde o acesso na hora e não dá para voltar atrás. As vendas, os caixas e os
          movimentos de estoque que você registrou continuam guardados, só deixam de ter seu nome.
        </p>
        {erroExcluir && <p className="form-msg-erro" style={{ marginBottom: 12 }}>{erroExcluir}</p>}
        <button className="btn btn-danger" onClick={() => { setErroExcluir(''); setConfirmando(true) }}>
          <Trash2 size={15} /> Excluir minha conta
        </button>
      </motion.section>

      <Modal
        open={confirmando}
        onClose={() => !excluindo && setConfirmando(false)}
        title="Excluir sua conta"
        subtitle={usuario.email}
      >
        <div className="stack">
          <p style={{ fontSize: 14 }}>
            Tem certeza? Ao confirmar, você sai do sistema e <b>não consegue mais entrar</b> com
            este e-mail.
          </p>
          {erroExcluir && <p className="form-msg-erro">{erroExcluir}</p>}
          <button className="btn btn-danger btn-block btn-lg" onClick={excluirConta} disabled={excluindo}>
            {excluindo ? <Spinner /> : 'Sim, excluir minha conta'}
          </button>
          <button className="btn btn-block" onClick={() => setConfirmando(false)} disabled={excluindo}>
            Não, voltar
          </button>
        </div>
      </Modal>
    </div>
  )
}
