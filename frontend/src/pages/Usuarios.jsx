import { useEffect, useState } from 'react'
import { Check, Eye, EyeOff, UserPlus, Power, Trash2, KeyRound } from 'lucide-react'
import { api } from '../services/api'
import { Confirmar, Modal, Spinner } from '../lib/ui'

const COR = { GERENTE: '#6e1a15', CAIXA: '#1f5d7a' }
const VAZIO = { nome: '', email: '', senha: '', perfil: 'CAIXA' }

export default function Usuarios() {
  const [lista, setLista] = useState([])
  const [erro, setErro] = useState('')
  const [novo, setNovo] = useState(false)
  const [form, setForm] = useState(VAZIO)
  const [salvando, setSalvando] = useState(false)
  const [trocando, setTrocando] = useState(null)
  const [senhaNova, setSenhaNova] = useState('')
  const [senhaRepetida, setSenhaRepetida] = useState('')
  const [aviso, setAviso] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [excluindo, setExcluindo] = useState(null)

  const carregar = () => api.usuarios().then(setLista).catch((e) => setErro(e.message))
  useEffect(() => {
    carregar()
  }, [])

  const senha = form.senha
  const contaDoEmail = form.email.split('@')[0].toLowerCase()
  const regrasDaSenha = [
    { texto: 'Pelo menos 8 caracteres', ok: senha.length >= 8 },
    { texto: 'Nada de sequência nem caractere repetido', ok: senha.length >= 8 && new Set(senha).size > 2 && !/^(0123456789|1234567890|12345678|87654321)/.test(senha) },
    {
      texto: 'Sem o nome do restaurante nem o e-mail da pessoa',
      ok:
        senha.length >= 8 &&
        !/gohan|buffet|restaurante/i.test(senha) &&
        (contaDoEmail.length < 3 || !senha.toLowerCase().includes(contaDoEmail)),
    },
  ]
  const senhaValida = regrasDaSenha.every((r) => r.ok)

  const abrirNovo = () => {
    setForm(VAZIO)
    setErro('')
    setAviso('')
    setVerSenha(false)
    setNovo(true)
  }

  const criar = async () => {
    setSalvando(true)
    setErro('')
    try {
      await api.criarUsuario(form)
      setNovo(false)
      setForm(VAZIO)
      carregar()
    } catch (err) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  const alternar = async (id) => {
    try {
      await api.alternarUsuario(id)
      carregar()
    } catch (e) {
      setErro(e.message)
    }
  }

  const abrirTroca = (u) => {
    setSenhaNova('')
    setSenhaRepetida('')
    setErro('')
    setAviso('')
    setTrocando(u)
  }

  const salvarSenha = async () => {
    setSalvando(true)
    setErro('')
    try {
      await api.trocarSenha(trocando.id, senhaNova)
      setAviso(`Senha de ${trocando.nome} trocada. Avise a pessoa antes do próximo turno.`)
      setTrocando(null)
    } catch (err) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  const excluir = async () => {
    setErro('')
    try {
      await api.removerUsuario(excluindo.id)
      setExcluindo(null)
      carregar()
    } catch (e) {
      setErro(e.message)
      setExcluindo(null)
    }
  }

  return (
    <div>
      <div className="page-head">
        <div className="eyebrow">Gerência</div>
        <h1>Usuários</h1>
        <p>Cadastre os caixas da equipe. Só o gerente acessa esta tela.</p>
      </div>

      {erro && <p className="form-msg-erro" style={{ marginBottom: 16 }}>{erro}</p>}
      {aviso && <p className="form-msg-ok" style={{ marginBottom: 16 }}>{aviso}</p>}

      <div className="row spread" style={{ marginBottom: 16 }}>
        <span className="muted">{lista.length} usuários</span>
        <button className="btn btn-primary" onClick={abrirNovo}>
          <UserPlus size={16} /> Novo usuário
        </button>
      </div>

      <section className="glass glass-pad">
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Perfil</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lista.map((u) => (
                <tr key={u.id}>
                  <td>{u.nome}</td>
                  <td className="muted">{u.email}</td>
                  <td>
                    <span className="chip neutral" style={{ color: COR[u.perfil] }}>
                      <span className="chip-dot" />
                      {u.perfil}
                    </span>
                  </td>
                  <td>
                    {u.ativo ? (
                      <span className="chip ok"><span className="chip-dot" />ativo</span>
                    ) : (
                      <span className="chip danger"><span className="chip-dot" />inativo</span>
                    )}
                  </td>
                  <td className="num">
                    <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                      <button className="btn btn-sm btn-ghost" title="Trocar senha" onClick={() => abrirTroca(u)}>
                        <KeyRound size={14} /> Senha
                      </button>
                      {u.perfil !== 'GERENTE' && (
                        <>
                          <button className="btn btn-sm btn-ghost" onClick={() => alternar(u.id)}>
                            <Power size={14} /> {u.ativo ? 'Desativar' : 'Ativar'}
                          </button>
                          <button className="btn btn-sm btn-ghost danger" title="Excluir usuário" onClick={() => setExcluindo(u)}>
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {lista.length === 0 && (
                <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 24 }}>Nenhum usuário.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Confirmar
        aberto={!!excluindo}
        titulo="Excluir usuário"
        subtitulo={excluindo ? `${excluindo.nome} · ${excluindo.email}` : ''}
        acao="Excluir usuário"
        onConfirmar={excluir}
        onCancelar={() => setExcluindo(null)}
      >
        <p style={{ fontSize: 14 }}>
          A pessoa perde o acesso na hora e não dá para voltar atrás. O histórico de vendas, caixas
          e movimentos de estoque continua guardado, só deixa de ter o nome dela.
        </p>
      </Confirmar>

      <Modal
        open={!!trocando}
        onClose={() => !salvando && setTrocando(null)}
        title="Trocar senha"
        subtitle={trocando ? `${trocando.nome} · ${trocando.email}` : ''}
      >
        <div className="stack">
          <label className="field">Nova senha (mínimo 8)<input type="password" value={senhaNova} onChange={(e) => setSenhaNova(e.target.value)} autoFocus /></label>
          <label className="field">Repita a nova senha<input type="password" value={senhaRepetida} onChange={(e) => setSenhaRepetida(e.target.value)} /></label>
          {senhaRepetida.length > 0 && senhaNova !== senhaRepetida && (
            <p className="form-msg-erro">As duas senhas não são iguais.</p>
          )}
          <p className="muted" style={{ fontSize: 12.5 }}>
            Quem já estiver logado continua no sistema até a sessão vencer. A senha nova vale no próximo login.
          </p>
          {erro && <p className="form-msg-erro">{erro}</p>}
          <button
            className="btn btn-primary btn-block"
            onClick={salvarSenha}
            disabled={salvando || senhaNova.length < 8 || senhaNova !== senhaRepetida}
          >
            {salvando ? <Spinner /> : 'Salvar nova senha'}
          </button>
        </div>
      </Modal>

      <Modal open={novo} onClose={() => !salvando && setNovo(false)} title="Novo usuário" subtitle="Gerentes não podem ser criados por aqui.">
        <div className="stack">
          <label className="field">Nome<input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} autoFocus /></label>
          <label className="field">E-mail<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label className="field">
            Senha
            <span className="campo-senha">
              <input
                type={verSenha ? 'text' : 'password'}
                value={form.senha}
                onChange={(e) => setForm({ ...form, senha: e.target.value })}
              />
              <button
                type="button"
                className="olho"
                onClick={() => setVerSenha((v) => !v)}
                title={verSenha ? 'Esconder a senha' : 'Mostrar a senha'}
                aria-label={verSenha ? 'Esconder a senha' : 'Mostrar a senha'}
              >
                {verSenha ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>

          <ul className="regras-senha">
            {regrasDaSenha.map((r) => (
              <li key={r.texto} className={r.ok ? 'ok' : ''}>
                <span className="marca">{r.ok ? <Check size={12} /> : null}</span>
                {r.texto}
              </li>
            ))}
          </ul>

          {erro && <p className="form-msg-erro">{erro}</p>}

          <button className="btn btn-primary btn-block" onClick={criar} disabled={salvando || form.nome.length < 2 || !senhaValida}>
            {salvando ? <Spinner /> : 'Criar usuário'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
