import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../store/StoreContext'
import { usePageTitle } from '../lib/usePageTitle'
import Reveal from '../components/Reveal'
import Icon from '../components/Icon'

export default function Auth() {
  usePageTitle('Acceder')
  const { user, auth, authReady, busy } = useStore()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ email: '', password: '', displayName: '' })
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/perfil'

  useEffect(() => {
    if (authReady && user) navigate(user.role === 'admin' ? '/admin' : from, { replace: true })
  }, [authReady, user, navigate, from])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      if (mode === 'register') {
        await auth.register({ email: form.email, password: form.password, displayName: form.displayName })
      } else {
        await auth.login({ email: form.email, password: form.password })
      }
    } catch (err) {
      setError(err.message || 'No se pudo completar la acción.')
    }
  }

  return (
    <section className="section auth-section">
      <div className="container auth-layout">
        <Reveal className="auth-copy">
          <span className="eyebrow"><span className="eyebrow__dot" aria-hidden="true" />Cuenta XGU</span>
          <h1>Entra al <span className="text-gradient">universo</span></h1>
          <p className="lead">Crea tu cuenta para comentar, calificar juegos y enviar solicitudes a la comunidad XGamingUniverse111.</p>
          <div className="glass-panel glass-panel--compact">
            <div className="glass-panel__row"><Icon name="shield" size={18} /><div><strong>Acceso real</strong><span>Autenticación por correo y contraseña.</span></div></div>
            <div className="glass-panel__row"><Icon name="user" size={18} /><div><strong>Perfil</strong><span>Tu identidad dentro de la comunidad.</span></div></div>
          </div>
        </Reveal>

        <Reveal className="auth-card" delay={100}>
          <div className="auth-tabs">
            <button className={`auth-tab ${mode === 'login' ? 'is-active' : ''}`} onClick={() => setMode('login')} type="button">Iniciar sesión</button>
            <button className={`auth-tab ${mode === 'register' ? 'is-active' : ''}`} onClick={() => setMode('register')} type="button">Crear cuenta</button>
          </div>
          <form className="form" onSubmit={submit}>
            {mode === 'register' && (
              <label className="field"><span>Nombre visible</span><input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="Tu nombre en la comunidad" maxLength={40} /></label>
            )}
            <label className="field"><span>Correo</span><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required placeholder="tu@correo.com" /></label>
            <label className="field"><span>Contraseña</span><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} placeholder="Mínimo 6 caracteres" /></label>
            {error && <p className="form-error">{error}</p>}
            <button className="btn btn--primary btn--full" type="submit" disabled={busy}>
              <Icon name={mode === 'register' ? 'sparkles' : 'login'} size={16} />
              {busy ? 'Procesando...' : mode === 'register' ? 'Crear cuenta' : 'Entrar'}
            </button>
          </form>
          <p className="auth-note muted">
            {mode === 'register' ? 'Al registrarte aceptas participar con respeto en la comunidad.' : '¿No tienes cuenta? Usa la pestaña “Crear cuenta”.'}
          </p>
        </Reveal>
      </div>
    </section>
  )
}
