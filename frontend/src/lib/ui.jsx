import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

export const brl = (v) =>
  v === null || v === undefined
    ? '-'
    : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export function Spinner({ className = '' }) {
  return <span className={`spinner ${className}`} />
}

export function Esqueleto({ linhas = 4, altura = 46 }) {
  return (
    <div className="esqueleto" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }).map((_, i) => (
        <span key={i} style={{ height: altura }} />
      ))}
    </div>
  )
}

export function EsqueletoGrade({ itens = 6, altura = 118 }) {
  return (
    <div className="esqueleto-grade" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: itens }).map((_, i) => (
        <span key={i} style={{ height: altura }} />
      ))}
    </div>
  )
}

export function Empty({ icon: Icon, children }) {
  return (
    <div className="empty">
      {Icon && <Icon />}
      <p>{children}</p>
    </div>
  )
}

export function Modal({ open, onClose, title, subtitle, children }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12, ease: 'easeOut' }}
          onClick={onClose}
        >
          <motion.div
            className="glass modal"
            initial={{ scale: 0.97, y: 8, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.98, y: 4, opacity: 0 }}
            transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row spread" style={{ marginBottom: 4 }}>
              <h3>{title}</h3>
              <button className="btn btn-ghost btn-sm" style={{ padding: 7 }} onClick={onClose}>
                <X size={16} />
              </button>
            </div>
            {subtitle && <p className="modal-sub">{subtitle}</p>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Confirmar({ aberto, titulo, subtitulo, children, acao = 'Confirmar', ocupado, onConfirmar, onCancelar }) {
  return (
    <Modal open={aberto} onClose={() => !ocupado && onCancelar()} title={titulo} subtitle={subtitulo}>
      <div className="stack">
        {children}
        <button className="btn btn-perigo btn-block btn-lg" onClick={onConfirmar} disabled={ocupado}>
          {ocupado ? <Spinner /> : acao}
        </button>
        <button className="btn btn-block" onClick={onCancelar} disabled={ocupado}>
          Cancelar
        </button>
      </div>
    </Modal>
  )
}

export const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.18, ease: 'easeOut' },
}
