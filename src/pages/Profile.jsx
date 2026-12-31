import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store/StoreContext'
import { usePageTitle } from '../lib/usePageTitle'
import Reveal from '../components/Reveal'
import Icon from '../components/Icon'

export default function Profile() {
  usePageTitle('Mi perfil')
  const { user, auth, actions, isAdmin, busy, notify } = useStore()
  const [form, setForm] = useState({ display_name: '', bio: '', avatar_url: '' })
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm: '' })

  useEffect(() => {
    if (user) setForm({ display_name: user.display_name || '', bio: user.bio || '', avatar_url: user.avatar_url || '' })
  }, [user])

  if (!user) return null

  const save = async (e) => {
    e.preventDefault()
    await actions.updateProfile(form)
  }

  const savePassword = async (e) => {
    e.preventDefault()
    if (pw.new_password.length < 8) return notify('La nueva contraseña debe tener al menos 8 caracteres.', 'error')
    if (pw.new_password !== pw.confirm) return notify('Las contraseñas no coinciden.', 'error')
    try {
      await actions.changePassword({ current_password: pw.current_password, new_password: pw.new_password })
      setPw({ current_password: '', new_password: '', confirm: '' })
    } catch {
      // el aviso de error ya lo muestra el store
    }
  }

  return (
    <section className="section">
      <div className="container profile-layout">
        <Reveal className="panel">
          <div className="panel__head">
            <div>
              <span className="eyebrow eyebrow--plain">Mi perfil</span>
              <h1>{user.display_name || 'Usuario'}</h1>
              <p className="muted">{user.email}</p>
            </div>
            <span className={`chip chip--status ${isAdmin ? 'chip--glow' : 'chip--soft'}`}>{isAdmin ? 'Administrador' : 'Miembro'}</span>
          </div>

          <form className="form" onSubmit={save}>
            <label className="field"><span>Nombre visible</span><input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} maxLength={40} /></label>
            <label className="field"><span>Bio</span><textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} maxLength={180} rows={3} placeholder="Cuéntale algo a la comunidad." /></label>
            <label className="field"><span>URL de avatar (opcional)</span><input value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} placeholder="https://..." /></label>
            <div className="hero__actions">
              <button className="btn btn--primary" type="submit" disabled={busy}><Icon name="check" size={16} /> Guardar perfil</button>
              <button className="btn btn--ghost" type="button" onClick={auth.logout}><Icon name="logout" size={16} /> Cerrar sesión</button>
              {isAdmin && <Link className="btn btn--glow" to="/admin"><Icon name="settings" size={16} /> Administración</Link>}
            </div>
          </form>

          <form className="form profile-password" onSubmit={savePassword}>
            <div className="panel__head">
              <div>
                <span className="eyebrow eyebrow--plain">Seguridad</span>
                <h2>Cambiar contraseña</h2>
              </div>
            </div>
            <label className="field"><span>Contraseña actual</span>
              <input type="password" autoComplete="current-password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} placeholder="Tu contraseña actual" required />
            </label>
            <label className="field"><span>Nueva contraseña</span>
              <input type="password" autoComplete="new-password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} placeholder="Mínimo 8 caracteres" required />
            </label>
            <label className="field"><span>Repite la nueva contraseña</span>
              <input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} placeholder="Escribe otra vez la nueva contraseña" required />
            </label>
            <div className="hero__actions">
              <button className="btn btn--primary" type="submit" disabled={busy}><Icon name="lock" size={16} /> Actualizar contraseña</button>
            </div>
          </form>
        </Reveal>

        <Reveal className="panel" delay={100}>
          <div className="panel__head"><div><span className="eyebrow eyebrow--plain">Accesos</span><h2>Tu espacio</h2></div></div>
          <div className="glass-panel glass-panel--compact">
            <Link className="glass-panel__row glass-panel__row--link" to="/juegos"><Icon name="gamepad" size={18} /><div><strong>Videojuegos</strong><span>Explora la biblioteca.</span></div></Link>
            <Link className="glass-panel__row glass-panel__row--link" to="/comunidad"><Icon name="message" size={18} /><div><strong>Comunidad</strong><span>Comenta y envía solicitudes.</span></div></Link>
            <Link className="glass-panel__row glass-panel__row--link" to="/novedades"><Icon name="news" size={18} /><div><strong>Novedades</strong><span>Últimas actualizaciones.</span></div></Link>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
