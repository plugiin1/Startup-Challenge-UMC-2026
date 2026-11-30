import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { LogOut, Menu, X } from 'lucide-react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Logo from './components/Logo'
import Caixa from './pages/Caixa'
import Cardapio from './pages/Cardapio'
import Comandas from './pages/Comandas'
import Estoque from './pages/Estoque'
import Login from './pages/Login'
import Perfil from './pages/Perfil'
import Privacidade from './pages/Privacidade'
import Registros from './pages/Registros'
import Relatorios from './pages/Relatorios'
import Usuarios from './pages/Usuarios'
import { Modal, Spinner } from './lib/ui'

const MENU = [
  { path: '/comandas', nome: 'Comandas', perfis: ['GERENTE', 'CAIXA'] },
  { path: '/cardapio', nome: 'Cardápio', perfis: ['GERENTE'] },
  { path: '/caixa', nome: 'Caixa', perfis: ['GERENTE', 'CAIXA'] },
  { path: '/estoque', nome: 'Estoque', perfis: ['GERENTE', 'CAIXA'] },
  { path: '/relatorios', nome: 'Dashboard', perfis: ['GERENTE', 'CAIXA'] },
  { path: '/usuarios', nome: 'Usuários', perfis: ['GERENTE'] },
  { path: '/privacidade', nome: 'Dados', perfis: ['GERENTE'] },
  { path: '/registros', nome: 'Logs', perfis: ['GERENTE'] },
  { path: '/perfil', nome: 'Meu perfil', perfis: ['GERENTE', 'CAIXA'] },
]

const PERFIL_COR = {
  GERENTE: '#6e1a15',
  CAIXA: '#15705a',
}

function TopNav() {
  const { usuario, sair } = useAuth()
  const { pathname } = useLocation()
  const [aberto, setAberto] = useState(false)
  const itens = MENU.filter((m) => m.perfis.includes(usuario.perfil))
  const inicial = usuario.nome?.trim()?.[0]?.toUpperCase() || 'U'
  const atual = itens.find((m) => m.path === pathname)

  useEffect(() => {
    setAberto(false)
  }, [pathname])

  return (
    <header className="topnav">
      <div className="topnav-inner">
        <NavLink to="/relatorios" className="nav-logo" title="Ir para o Dashboard">
          <Logo size={34} />
        </NavLink>

        <div className="nav-user">
          <div className="menu-wrap">
            <button
              className={`menu-btn ${aberto ? 'on' : ''}`}
              onClick={() => setAberto((v) => !v)}
              title={atual?.nome || 'Menu'}
              aria-label="Abrir o menu"
            >
              {aberto ? <X size={24} /> : <Menu size={24} />}
            </button>

            <AnimatePresence>
              {aberto && (
                <>
                  <motion.div
                    className="menu-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setAberto(false)}
                  />
                  <motion.nav
                    className="menu-dropdown"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                  >
                    {itens.map((m) => (
                      <NavLink key={m.path} to={m.path} className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}>
                        {m.nome}
                      </NavLink>
                    ))}
                  </motion.nav>
                </>
              )}
            </AnimatePresence>
          </div>

          <NavLink to="/perfil" className="nav-eu" title="Meu perfil">
            <div className="meta">
              <b>{usuario.nome}</b>
              <span>{usuario.perfil}</span>
            </div>
            <div className="avatar" style={{ background: PERFIL_COR[usuario.perfil] }}>
              {inicial}
            </div>
          </NavLink>
          <button className="logout" onClick={() => sair()} title="Sair">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  )
}

function Pagina({ children }) {
  const { pathname } = useLocation()

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <Routes>{children}</Routes>
    </motion.div>
  )
}

function AvisoDeInatividade() {
  const { segundosRestantes, continuar, sair } = useAuth()

  return (
    <Modal
      open={segundosRestantes !== null}
      onClose={continuar}
      title="Ainda está aí?"
      subtitle="O sistema está parado há um tempo."
    >
      <div className="stack">
        <p style={{ fontSize: 14.5 }}>
          Por segurança, sua sessão será encerrada em <b>{segundosRestantes}s</b>. Ninguém deve
          ficar com o caixa aberto num computador sem uso.
        </p>
        <button className="btn btn-primary btn-block btn-lg" onClick={continuar}>
          Continuar no sistema
        </button>
        <button className="btn btn-block" onClick={() => sair()}>
          Sair agora
        </button>
      </div>
    </Modal>
  )
}

function Rotas() {
  const { usuario, carregando } = useAuth()

  if (carregando)
    return (
      <div className="center-screen">
        <Spinner className="dark" />
        <span>Carregando...</span>
      </div>
    )
  if (!usuario) return <Login />

  const inicial = '/comandas'

  return (
    <div className="shell">
      <TopNav />
      <AvisoDeInatividade />
      <main className="content">
        <Pagina>
          <Route path="/comandas" element={<Comandas />} />
          <Route path="/estoque" element={<Estoque />} />
          <Route path="/caixa" element={<Caixa />} />
          <Route path="/relatorios" element={<Relatorios />} />
          <Route path="/cardapio" element={<Cardapio />} />
          <Route path="/usuarios" element={<Usuarios />} />
          <Route path="/registros" element={<Registros />} />
          <Route path="/privacidade" element={<Privacidade />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="*" element={<Navigate to={inicial} replace />} />
        </Pagina>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Rotas />
      </AuthProvider>
    </BrowserRouter>
  )
}
