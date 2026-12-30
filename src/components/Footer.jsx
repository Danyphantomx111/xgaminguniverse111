import { Link } from 'react-router-dom'
import { useStore } from '../store/StoreContext'
import Logo from './Logo'
import Icon from './Icon'

const socialMeta = [
  { key: 'youtube', label: 'YouTube', icon: 'youtube' },
  { key: 'facebook', label: 'Facebook', icon: 'facebook' },
  { key: 'tiktok', label: 'TikTok', icon: 'tiktok' },
  { key: 'instagram', label: 'Instagram', icon: 'instagram' },
  { key: 'discord', label: 'Discord', icon: 'message' },
  { key: 'x', label: 'X', icon: 'globe' },
]

export default function Footer() {
  const { socialLinks, settings } = useStore()
  const links = socialMeta.filter((s) => String(socialLinks?.[s.key] || '').trim())

  return (
    <footer className="site-footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Link to="/" className="brand" aria-label="Ir al inicio">
            <span className="brand__mark"><Logo /></span>
            <span className="brand__text">
              <strong>XGAMING</strong>
              <span>UNIVERSE <b>111</b></span>
            </span>
          </Link>
          <p>{settings?.tagline || 'Portal oficial de videojuegos, comunidad y novedades.'}</p>
          <div className="footer__badge">
            <Icon name="sparkles" size={14} />
            <span>Universo XGU</span>
          </div>
        </div>

        <div className="footer__col">
          <h4>Portal</h4>
          <Link to="/">Inicio</Link>
          <Link to="/juegos">Videojuegos</Link>
          <Link to="/novedades">Novedades</Link>
          <Link to="/comunidad">Comunidad</Link>
          <Link to="/nosotros">Nosotros</Link>
        </div>

        <div className="footer__col">
          <h4>Cuenta</h4>
          <Link to="/acceso">Acceder</Link>
          <Link to="/perfil">Mi perfil</Link>
          <Link to="/admin">Administración</Link>
        </div>

        <div className="footer__col">
          <h4>Redes sociales</h4>
          {links.length ? links.map((s) => (
            <a key={s.key} href={socialLinks[s.key]} target="_blank" rel="noopener noreferrer">
              <Icon name={s.icon} size={14} /> {s.label}
            </a>
          )) : <span className="footer__muted">Los enlaces se configuran desde administración.</span>}
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} XGamingUniverse111. Todos los derechos reservados.</span>
        <span>Portal oficial · Videojuegos · Comunidad</span>
      </div>
    </footer>
  )
}
