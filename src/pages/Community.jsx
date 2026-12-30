import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store/StoreContext'
import { usePageTitle } from '../lib/usePageTitle'
import { formatDate } from '../lib/format'
import Reveal from '../components/Reveal'
import Icon from '../components/Icon'

export default function Community() {
  usePageTitle('Comunidad')
  const { user, profiles, actions, busy } = useStore()
  const [form, setForm] = useState({ title: '', description: '', contact: '' })
  const [sent, setSent] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    await actions.createSubmission(form)
    setForm({ title: '', description: '', contact: '' })
    setSent(true)
  }

  const publicProfiles = profiles.filter((p) => p.status !== 'blocked').slice(0, 12)

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow"><span className="eyebrow__dot" aria-hidden="true" />Comunidad</span>
          <h1>Juega, comenta y <span className="text-gradient">crea</span></h1>
          <p className="lead">La comunidad de XGamingUniverse111 reúne jugadores y creadores. Crea tu perfil, participa y envía tu videojuego.</p>
          {!user && (
            <div className="hero__actions">
              <Link to="/acceso" className="btn btn--primary">Crear cuenta / Iniciar sesión</Link>
            </div>
          )}
        </div>
      </section>

      <section className="section section--tight">
        <div className="container community-layout">
          <Reveal className="panel">
            <div className="panel__head">
              <div><span className="eyebrow eyebrow--plain">Participa</span><h2>Cómo funciona</h2></div>
            </div>
            <div className="steps">
              <div className="step"><span className="step__n">1</span><div><strong>Crea tu cuenta</strong><p>Regístrate con tu correo para tener perfil en el portal.</p></div></div>
              <div className="step"><span className="step__n">2</span><div><strong>Explora y califica</strong><p>Juega, comenta y califica los videojuegos disponibles.</p></div></div>
              <div className="step"><span className="step__n">3</span><div><strong>Envía tu proyecto</strong><p>Si eres creador, manda tu solicitud para publicar tu videojuego.</p></div></div>
            </div>
            <div className="rules-note">
              <Icon name="shield" size={18} />
              <p>Los comentarios están sujetos a moderación. El administrador puede ocultar o eliminar contenido que no cumpla las normas de la comunidad.</p>
            </div>
          </Reveal>

          <Reveal className="panel" delay={100}>
            <div className="panel__head">
              <div><span className="eyebrow eyebrow--plain">Creadores</span><h2>Enviar solicitud de videojuego</h2></div>
            </div>
            {user ? (
              <form className="form" onSubmit={onSubmit}>
                <label className="field"><span>Nombre del videojuego *</span><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={80} placeholder="Ej. Mi juego indie" /></label>
                <label className="field"><span>Descripción *</span><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required maxLength={800} rows={4} placeholder="Describe tu juego, plataforma, estado y enlace de demo si existe." /></label>
                <label className="field"><span>Contacto</span><input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} maxLength={120} placeholder="Correo, web o red social" /></label>
                <button className="btn btn--primary" type="submit" disabled={busy}><Icon name="send" size={16} /> Enviar solicitud</button>
                {sent && <p className="form-success">Solicitud enviada. El administrador la revisará.</p>}
              </form>
            ) : (
              <div className="empty-inline">
                <p className="muted">Inicia sesión para enviar una solicitud de publicación.</p>
                <Link to="/acceso" className="btn btn--glow">Acceder</Link>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow eyebrow--plain">Miembros</span>
              <h2>Perfiles de la <span className="text-gradient">comunidad</span></h2>
            </div>
          </Reveal>
          <div className="profiles-grid">
            {publicProfiles.map((p, i) => (
              <Reveal key={p.id} delay={i * 40} className="profile-card">
                <div className="profile-card__avatar">{(p.display_name || 'U').slice(0, 1).toUpperCase()}</div>
                <div>
                  <strong>{p.display_name || 'Usuario'}</strong>
                  <span className="muted">{p.role === 'admin' ? 'Administrador' : 'Miembro'}</span>
                </div>
                {p.bio && <p>{p.bio}</p>}
                <small className="muted">Desde {formatDate(p.created_at)}</small>
              </Reveal>
            ))}
            {!publicProfiles.length && <p className="muted">Aún no hay perfiles públicos visibles.</p>}
          </div>
        </div>
      </section>
    </>
  )
}
