import { useStore } from '../store/StoreContext'
import { usePageTitle } from '../lib/usePageTitle'
import Reveal from '../components/Reveal'
import Icon from '../components/Icon'

export default function About() {
  usePageTitle('Nosotros')
  const { settings, socialLinks } = useStore()
  const socials = [
    { key: 'youtube', label: 'YouTube', icon: 'youtube' },
    { key: 'facebook', label: 'Facebook', icon: 'facebook' },
    { key: 'tiktok', label: 'TikTok', icon: 'tiktok' },
    { key: 'instagram', label: 'Instagram', icon: 'instagram' },
  ].filter((s) => socialLinks?.[s.key])

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow"><span className="eyebrow__dot" aria-hidden="true" />Nosotros</span>
          <h1>El universo <span className="text-gradient">XGamingUniverse111</span></h1>
          <p className="lead">{settings.tagline || 'Portal oficial de videojuegos, comunidad y novedades.'}</p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container split-feature">
          <Reveal className="split-feature__copy">
            <span className="eyebrow eyebrow--plain">Misión</span>
            <h2>Crear juegos con <span className="text-gradient">alma propia.</span></h2>
            <p className="lead">XGamingUniverse111 es el espacio oficial donde se reúnen nuestros videojuegos, avances, comunidad y canales. La meta es construir experiencias memorables y una comunidad que crezca junto a cada proyecto.</p>
            <div className="hero__actions">
              {socials.map((s) => (
                <a key={s.key} href={socialLinks[s.key]} target="_blank" rel="noopener noreferrer" className="btn btn--ghost"><Icon name={s.icon} size={16} /> {s.label}</a>
              ))}
            </div>
          </Reveal>
          <Reveal className="split-feature__panel" delay={100}>
            <div className="glass-panel">
              <div className="glass-panel__row"><Icon name="gamepad" size={18} /><div><strong>Videojuegos</strong><span>Fichas, versiones y acceso a juegos disponibles.</span></div></div>
              <div className="glass-panel__row"><Icon name="news" size={18} /><div><strong>Novedades</strong><span>Actualizaciones y avances del desarrollo.</span></div></div>
              <div className="glass-panel__row"><Icon name="message" size={18} /><div><strong>Comunidad</strong><span>Perfiles, comentarios y solicitudes de creadores.</span></div></div>
              <div className="glass-panel__row"><Icon name="shield" size={18} /><div><strong>Portal oficial</strong><span>Un punto central para todo el universo XGU.</span></div></div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}
