import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api, clearToken, getToken, setToken } from '../services/api'

const AuthContext = createContext(null)

const MINUTOS_ATE_SAIR = 20
const SEGUNDOS_DE_AVISO = 60
const EVENTOS = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'visibilitychange']

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [motivoSaida, setMotivoSaida] = useState('')
  const [segundosRestantes, setSegundosRestantes] = useState(null)
  const ultimoUso = useRef(Date.now())

  useEffect(() => {
    if (!getToken()) {
      setCarregando(false)
      return
    }
    api
      .me()
      .then(setUsuario)
      .catch(() => clearToken())
      .finally(() => setCarregando(false))
  }, [])

  const entrar = async (email, senha) => {
    const dados = await api.login(email, senha)
    setToken(dados.access_token)
    setUsuario(dados.usuario)
    setMotivoSaida('')
    setSegundosRestantes(null)
    ultimoUso.current = Date.now()
  }

  const sair = useCallback((motivo = '') => {
    clearToken()
    setUsuario(null)
    setSegundosRestantes(null)
    setMotivoSaida(motivo)
  }, [])

  const continuar = useCallback(() => {
    ultimoUso.current = Date.now()
    setSegundosRestantes(null)
  }, [])

  useEffect(() => {
    if (!usuario) return undefined

    const marcar = () => {
      if (document.visibilityState === 'hidden') return
      ultimoUso.current = Date.now()
    }
    EVENTOS.forEach((evento) => window.addEventListener(evento, marcar, { passive: true }))

    const limite = MINUTOS_ATE_SAIR * 60 * 1000
    const relogio = setInterval(() => {
      const parado = Date.now() - ultimoUso.current
      const faltam = Math.ceil((limite - parado) / 1000)

      if (faltam <= 0) {
        sair('Sua sessão foi encerrada porque o sistema ficou parado. Entre de novo para continuar.')
      } else if (faltam <= SEGUNDOS_DE_AVISO) {
        setSegundosRestantes(faltam)
      } else {
        setSegundosRestantes((atual) => (atual === null ? null : null))
      }
    }, 1000)

    return () => {
      EVENTOS.forEach((evento) => window.removeEventListener(evento, marcar))
      clearInterval(relogio)
    }
  }, [usuario, sair])

  return (
    <AuthContext.Provider
      value={{ usuario, carregando, entrar, sair, motivoSaida, segundosRestantes, continuar }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
