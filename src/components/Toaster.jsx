import { useStore } from '../store/StoreContext'
import Icon from './Icon'

export default function Toaster() {
  const { toasts, dismissToast } = useStore()
  if (!toasts.length) return null

  return (
    <div className="toaster" role="region" aria-label="Notificaciones" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.tone}`}>
          <Icon
            name={toast.tone === 'error' ? 'alert' : toast.tone === 'success' ? 'check' : 'info'}
            size={18}
          />
          <span>{toast.message}</span>
          <button
            type="button"
            className="toast__close"
            onClick={() => dismissToast(toast.id)}
            aria-label="Cerrar notificación"
          >
            <Icon name="close" size={15} />
          </button>
        </div>
      ))}
    </div>
  )
}
