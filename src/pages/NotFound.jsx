import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle'

export default function NotFound({ title = 'Página no encontrada', message = 'La ruta que buscas no existe dentro del universo XGamingUniverse111.', backTo = '/', backLabel = 'Volver al inicio' }) {
  usePageTitle('No encontrada')
  return (
    <section className="section">
      <div className="container empty-state empty-state--page">
        <span className="empty-state__code">404</span>
        <h1>{title}</h1>
        <p>{message}</p>
        <Link to={backTo} className="btn btn--primary">{backLabel}</Link>
      </div>
    </section>
  )
}
