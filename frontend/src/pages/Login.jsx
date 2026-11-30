import { useState } from 'react'
import { Check, ArrowRight, Clock3, Eye, EyeOff, MapPin } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Spinner } from '../lib/ui'
import Logo from '../components/Logo'

const FEATS = [
  'A pesagem do prato vira comanda na hora',
  'O estoque baixa sozinho e avisa quando falta',
  'O caixa bate com a gaveta e as maquininhas',
  'O movimento do almoço num painel, em tempo real',
]

export default function Login() {
  const { entrar, motivoSaida } = useAuth()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [vendo, setVendo] = useState(false)

  const submeter = async (ev, e = email, s = senha) => {
    ev?.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await entrar(e, s)
    } catch (err) {
      setErro(err.message)
      setEnviando(false)
    }
  }

  return (
    <div className="auth">
      <aside className="auth-aside">
        <Logo tone="light" size={44} />
        <h2>Sabores, pessoas e histórias, sempre à mesa.</h2>
        <p className="lead">
          Buffet brasileiro e asiático em Arujá. Enquanto a casa cuida da mesa, este sistema
          cuida do salão: pesagem, comanda, estoque e caixa do primeiro prato ao fim do dia.
        </p>
        <ul className="feat-list">
          {FEATS.map((f) => (
            <li key={f}>
              <span className="ck">
                <Check />
              </span>
              {f}
            </li>
          ))}
        </ul>
        <div className="auth-casa">
          <span><Clock3 size={15} /> Segunda a sexta, 11h às 15h</span>
          <span><MapPin size={15} /> Rua Campos Sales, 26 — Arujá</span>
        </div>
      </aside>

      <div className="auth-form">
        <div className="auth-card">
          <Logo size={52} />
          <h1>Entrar</h1>
          <p className="muted" style={{ marginBottom: 26, fontSize: 15.5 }}>
            Entre com seu e-mail e senha.
          </p>

          <form className="stack" onSubmit={submeter}>
            <label className="field">
              E-mail
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
            </label>
            <label className="field">
              Senha
              <span className="campo-senha">
                <input
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  type={vendo ? 'text' : 'password'}
                  required
                />
                <button
                  type="button"
                  className="olho"
                  onClick={() => setVendo((v) => !v)}
                  title={vendo ? 'Esconder senha' : 'Mostrar senha'}
                  aria-label={vendo ? 'Esconder senha' : 'Mostrar senha'}
                >
                  {vendo ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>

            {!erro && motivoSaida && <p className="form-msg-aviso">{motivoSaida}</p>}
            {erro && <p className="form-msg-erro">{erro}</p>}

            <button className="btn btn-primary btn-lg btn-block" disabled={enviando} style={{ marginTop: 4 }}>
              {enviando ? <Spinner /> : <>Entrar <ArrowRight size={17} /></>}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
