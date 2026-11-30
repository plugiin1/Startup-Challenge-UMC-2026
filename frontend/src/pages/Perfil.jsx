import { useState } from 'react'
import { motion } from 'framer-motion'
import { KeyRound, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { fadeUp, Spinner } from '../lib/ui'

const DESCRICAO = {
  GERENTE: 'Acesso total: cardápio, estoque, caixa, relatórios e equipe.',
  CAIXA: 'Comandas, estoque, caixa e relatórios do dia.',
}

export default function Perfil() {
  const { usuario } = useAuth()
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [repetida, setRepetida] = useState('')
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [salvando, setSalvando] = useState(false)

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
    </div>
  )
}
