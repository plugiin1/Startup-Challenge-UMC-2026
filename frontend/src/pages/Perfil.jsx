import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, Check, Eye, EyeOff, KeyRound, Mail, ShieldCheck, Trash2, UserRound } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { fadeUp, Modal, Spinner } from '../lib/ui'

const mascarar = (email) => {
  const [usuario, dominio] = String(email || '').split('@')
  if (!dominio) return email
  const visivel = usuario.slice(0, 2)
  return `${visivel}${'•'.repeat(Math.max(3, usuario.length - 2))}@${dominio}`
}

const sequencial = (valor) => {
  if (!/^\d+$/.test(valor) || valor.length < 4) return false
  const passos = new Set([...valor].slice(1).map((c, i) => c.charCodeAt(0) - valor.charCodeAt(i)))
  return passos.size === 1 && (passos.has(1) || passos.has(-1))
}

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
  const [unicoGerente, setUnicoGerente] = useState(false)
  const [mostrarEmail, setMostrarEmail] = useState(false)
  const [mostrarSenha, setMostrarSenha] = useState(false)

  const inicial = usuario.nome?.trim()?.[0]?.toUpperCase() || 'U'
  const tipoSenha = mostrarSenha ? 'text' : 'password'
  const regras = [
    { texto: 'Pelo menos 8 caracteres', ok: nova.length >= 8 },
    { texto: 'Nada de sequência nem caractere repetido', ok: nova.length >= 8 && new Set(nova).size > 2 && !sequencial(nova) },
    { texto: 'Sem o nome do restaurante nem o seu e-mail', ok: nova.length >= 8 && !/gohan|buffet|restaurante/i.test(nova) && !nova.toLowerCase().includes(usuario.email.split('@')[0].toLowerCase()) },
  ]
  const iguais = nova === repetida
  const pronto = atual.length > 0 && nova.length >= 8 && iguais && nova !== atual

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

  useEffect(() => {
    if (usuario.perfil !== 'GERENTE') return
    api
      .usuarios()
      .then((lista) => {
        const gerentes = lista.filter((u) => u.perfil === 'GERENTE' && u.ativo)
        setUnicoGerente(gerentes.length <= 1)
      })
      .catch(() => {})
  }, [usuario.perfil])

  const excluirConta = async () => {
    setExcluindo(true)
    setErroExcluir('')
    try {
      await api.excluirMinhaConta()
      sair()
    } catch (err) {
      if (err.code === 'UNICO_GERENTE') {
        setUnicoGerente(true)
        setConfirmando(false)
      }
      setErroExcluir(err.code === 'UNICO_GERENTE' ? '' : err.message)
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
        <motion.section className="glass glass-pad perfil-card" {...fadeUp}>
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
              <b className="valor-oculto">
                <button
                  type="button"
                  className="olho"
                  onClick={() => setMostrarEmail((v) => !v)}
                  title={mostrarEmail ? 'Esconder e-mail' : 'Mostrar e-mail'}
                  aria-label={mostrarEmail ? 'Esconder e-mail' : 'Mostrar e-mail'}
                >
                  {mostrarEmail ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                {mostrarEmail ? usuario.email : mascarar(usuario.email)}
              </b>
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

          <div className="perfil-sair">
            {unicoGerente ? (
              <div className="aviso-bloqueio">
                <AlertTriangle size={17} />
                <span>
                  <b>Sua conta não pode ser excluída.</b>
                  Você é o único gerente ativo. Se a sua conta sumisse, ninguém conseguiria
                  administrar o restaurante. Cadastre outro gerente antes.
                </span>
              </div>
            ) : (
              <>
                <p className="muted" style={{ fontSize: 12.5, marginBottom: 10 }}>
                  Ao excluir, você perde o acesso na hora e não dá para voltar atrás. As vendas, os
                  caixas e os movimentos que você registrou continuam guardados, só deixam de ter
                  seu nome.
                </p>
                {erroExcluir && <p className="form-msg-erro" style={{ marginBottom: 10 }}>{erroExcluir}</p>}
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => { setErroExcluir(''); setConfirmando(true) }}
                >
                  <Trash2 size={15} /> Excluir minha conta
                </button>
              </>
            )}
          </div>
        </motion.section>

        <motion.section className="glass glass-pad perfil-card" {...fadeUp}>
          <div className="card-title">
            <span className="ico"><KeyRound /></span>
            <h3>Trocar minha senha</h3>
          </div>

          <form className="stack" onSubmit={salvar}>
            <label className="field">
              Senha atual
              <span className="campo-senha">
                <input type={tipoSenha} value={atual} onChange={(e) => setAtual(e.target.value)} autoComplete="current-password" />
                <button
                  type="button"
                  className="olho"
                  onClick={() => setMostrarSenha((v) => !v)}
                  title={mostrarSenha ? 'Esconder as senhas' : 'Mostrar as senhas'}
                  aria-label={mostrarSenha ? 'Esconder as senhas' : 'Mostrar as senhas'}
                >
                  {mostrarSenha ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>
            <label className="field">
              Nova senha
              <input type={tipoSenha} value={nova} onChange={(e) => setNova(e.target.value)} autoComplete="new-password" />
            </label>
            <label className="field">
              Repita a nova senha
              <input type={tipoSenha} value={repetida} onChange={(e) => setRepetida(e.target.value)} autoComplete="new-password" />
            </label>

            <ul className="regras-senha">
              {regras.map((r) => (
                <li key={r.texto} className={r.ok ? 'ok' : ''}>
                  <span className="marca">{r.ok ? <Check size={12} /> : null}</span>
                  {r.texto}
                </li>
              ))}
            </ul>

            {repetida.length > 0 && !iguais && <p className="form-msg-erro">As duas senhas não são iguais.</p>}
            {nova.length >= 8 && nova === atual && <p className="form-msg-erro">A senha nova precisa ser diferente da atual.</p>}
            {erro && <p className="form-msg-erro">{erro}</p>}
            {aviso && <p className="form-msg-ok">{aviso}</p>}

            <button className="btn btn-primary btn-block" disabled={salvando || !pronto}>
              {salvando ? <Spinner /> : 'Salvar nova senha'}
            </button>
          </form>

          <p className="muted" style={{ fontSize: 12.5, marginTop: 'auto', paddingTop: 14 }}>
            Sua sessão continua aberta depois da troca. A senha nova passa a valer no próximo login,
            e as sessões abertas em outros aparelhos caem na hora.
          </p>
        </motion.section>
      </div>

      <Modal
        open={confirmando}
        onClose={() => !excluindo && setConfirmando(false)}
        title="Excluir sua conta"
        subtitle={usuario.email}
      >
        <div className="stack">
          <p style={{ fontSize: 14.5 }}>
            Ao confirmar, você sai do sistema agora e <b>não consegue mais entrar</b> com este
            e-mail. Não dá para desfazer.
          </p>
          {erroExcluir && <p className="form-msg-erro">{erroExcluir}</p>}
          <button className="btn btn-perigo btn-block btn-lg" onClick={excluirConta} disabled={excluindo}>
            {excluindo ? <Spinner /> : <><Trash2 size={17} /> Sim, excluir minha conta</>}
          </button>
          <button className="btn btn-block" onClick={() => setConfirmando(false)} disabled={excluindo}>
            Não, voltar
          </button>
        </div>
      </Modal>
    </div>
  )
}
