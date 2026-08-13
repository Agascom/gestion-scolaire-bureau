import { type ReactNode, useEffect } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  titre: string
  onFermer: () => void
  large?: boolean
  children: ReactNode
}

/**
 * Fiche modale réutilisable pour les formulaires de création / modification.
 */
export default function Modal({ titre, onFermer, large = false, children }: ModalProps): JSX.Element {
  useEffect(() => {
    function surTouche(e: KeyboardEvent): void {
      if (e.key === 'Escape') onFermer()
    }
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [onFermer])

  return (
    <div className="modal-fond" onClick={onFermer}>
      <div
        className={`modal-conteneur${large ? ' grand' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-entete">
          <h2>{titre}</h2>
          <button className="modal-fermer" onClick={onFermer} aria-label="Fermer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="modal-corps">{children}</div>
      </div>
    </div>
  )
}