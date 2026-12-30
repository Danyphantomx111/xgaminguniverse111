import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store/StoreContext'
import { usePageTitle } from '../lib/usePageTitle'
import { formatDate, slugify, statusTone } from '../lib/format'
import { optimizeImage } from '../lib/image'
import Reveal from '../components/Reveal'
import Icon from '../components/Icon'
import Modal from '../components/Modal'

const emptyGame = { title: '', slug: '', shortDescription: '', description: '', cover: '', version: '', status: 'En desarrollo', platformsText: 'PC', tagsText: '', playUrl: '', downloadUrl: '', featured: false, visible: true }
const emptyNews = { title: '', excerpt: '', body: '', tag: 'Actualización', image: '', published: true }

export default function Admin() {
  usePageTitle('Administración')
  const { user, isAdmin, games, news, socialLinks, settings, comments, profiles, submissions, actions, notify, busy } = useStore()
  const { loadAdminData } = actions
  const [tab, setTab] = useState('games')
  const [gameForm, setGameForm] = useState(null)
  const [newsForm, setNewsForm] = useState(null)
  const [socialForm, setSocialForm] = useState({ youtube: '', facebook: '', tiktok: '', instagram: '', discord: '', x: '' })
  const [settingsForm, setSettingsForm] = useState({ siteName: '', tagline: '', heroTitle: '', heroSubtitle: '', contactEmail: '' })
  const [loadingAdmin, setLoadingAdmin] = useState(true)

  useEffect(() => {
    loadAdminData().finally(() => setLoadingAdmin(false))
  }, [loadAdminData])

  useEffect(() => { setSocialForm({ youtube: '', facebook: '', tiktok: '', instagram: '', discord: '', x: '', ...(socialLinks || {}) }) }, [socialLinks])
  useEffect(() => { setSettingsForm({ siteName: '', tagline: '', heroTitle: '', heroSubtitle: '', contactEmail: '', ...(settings || {}) }) }, [settings])

  if (!isAdmin) {
    return <section className="section"><div className="container empty-state"><Icon name="lock" size={28} /><h1>Acceso restringido</h1><p>Esta área es exclusiva del administrador.</p></div></section>
  }

  const stats = [
    { label: 'Videojuegos', value: games.length },
    { label: 'Novedades', value: news.length },
    { label: 'Comentarios', value: comments.length },
    { label: 'Solicitudes', value: submissions.length },
  ]

  const openGame = (game = null) => {
    if (!game) return setGameForm({ ...emptyGame })
    setGameForm({
      ...emptyGame,
      ...game,
      platformsText: (game.platforms || []).join(', '),
      tagsText: (game.tags || []).join(', '),
    })
  }
  const openNews = (item = null) => setNewsForm(item ? { ...emptyNews, ...item } : { ...emptyNews })

  const saveGame = async (e) => {
    e.preventDefault()
    const payload = {
      ...gameForm,
      slug: slugify(gameForm.slug || gameForm.title),
      platforms: gameForm.platformsText.split(',').map((s) => s.trim()).filter(Boolean),
      tags: gameForm.tagsText.split(',').map((s) => s.trim()).filter(Boolean),
    }
    delete payload.platformsText
    delete payload.tagsText
    await actions.saveGame(payload)
    setGameForm(null)
  }

  const saveNews = async (e) => {
    e.preventDefault()
    await actions.saveNews(newsForm)
    setNewsForm(null)
  }

  const handleImage = async (file, onValue) => {
    if (!file) return
    try {
      const dataUrl = await optimizeImage(file, { maxSize: 1400, quality: 0.82 })
      onValue(dataUrl)
      notify('Imagen cargada y optimizada.')
    } catch (err) {
      notify(err.message || 'No se pudo procesar la imagen.', 'error')
    }
  }

  return (
    <section className="section admin-section">
      <div className="container">
        <Reveal className="admin-head">
          <div>
            <span className="eyebrow"><span className="eyebrow__dot" aria-hidden="true" />Administración</span>
            <h1>Panel de <span className="text-gradient">control</span></h1>
            <p className="lead">Gestiona videojuegos, novedades, comunidad y redes sociales de XGamingUniverse111.</p>
          </div>
          <div className="admin-head__meta">
            <span className="chip chip--soft">Sesión: {user?.email}</span>
          </div>
        </Reveal>

        <div className="stats-grid">
          {stats.map((s) => <div key={s.label} className="stat-card"><strong>{s.value}</strong><span>{s.label}</span></div>)}
        </div>

        <div className="admin-tabs">
          {[
            ['games', 'Videojuegos', 'gamepad'],
            ['news', 'Novedades', 'news'],
            ['social', 'Redes', 'globe'],
            ['community', 'Comunidad', 'message'],
            ['users', 'Usuarios', 'user'],
            ['settings', 'Ajustes', 'settings'],
          ].map(([id, label, icon]) => (
            <button key={id} className={`admin-tab ${tab === id ? 'is-active' : ''}`} onClick={() => setTab(id)} type="button">
              <Icon name={icon} size={16} /> {label}
            </button>
          ))}
        </div>

        {loadingAdmin ? <p className="muted">Cargando datos de administración...</p> : null}

        {tab === 'games' && (
          <div className="admin-panel">
            <div className="admin-panel__head">
              <h2>Videojuegos</h2>
              <button className="btn btn--primary btn--sm" onClick={() => openGame()}><Icon name="plus" size={15} /> Nuevo juego</button>
            </div>
            <div className="admin-list">
              {games.map((g) => (
                <div key={g.id} className="admin-item">
                  <div className="admin-item__main">
                    <strong>{g.title}</strong>
                    <span className="muted">/{g.slug} · v{g.version || '—'} · {g.status}</span>
                  </div>
                  <div className="admin-item__meta">
                    <span className={`status-pill status-pill--${statusTone(g.status)}`}>{g.visible === false ? 'Oculto' : 'Visible'}</span>
                    {g.playUrl && <span className="chip chip--soft">Jugar</span>}
                    {g.downloadUrl && <span className="chip chip--soft">Descarga</span>}
                  </div>
                  <div className="admin-item__actions">
                    <button className="btn btn--ghost btn--sm" onClick={() => openGame(g)}>Editar</button>
                    <button className="btn btn--danger btn--sm" onClick={() => confirm('¿Eliminar este videojuego?') && actions.deleteGame(g.id)}>Eliminar</button>
                  </div>
                </div>
              ))}
              {!games.length && <p className="muted">No hay videojuegos.</p>}
            </div>
          </div>
        )}

        {tab === 'news' && (
          <div className="admin-panel">
            <div className="admin-panel__head">
              <h2>Novedades</h2>
              <button className="btn btn--primary btn--sm" onClick={() => openNews()}><Icon name="plus" size={15} /> Nueva novedad</button>
            </div>
            <div className="admin-list">
              {news.map((n) => (
                <div key={n.id} className="admin-item">
                  <div className="admin-item__main">
                    <strong>{n.title}</strong>
                    <span className="muted">{n.tag} · {formatDate(n.published_at || n.created_at)} · {n.published === false ? 'Borrador' : 'Publicada'}</span>
                  </div>
                  <div className="admin-item__actions">
                    <button className="btn btn--ghost btn--sm" onClick={() => openNews(n)}>Editar</button>
                    <button className="btn btn--danger btn--sm" onClick={() => confirm('¿Eliminar esta novedad?') && actions.deleteNews(n.id)}>Eliminar</button>
                  </div>
                </div>
              ))}
              {!news.length && <p className="muted">No hay novedades.</p>}
            </div>
          </div>
        )}

        {tab === 'social' && (
          <div className="admin-panel">
            <div className="admin-panel__head"><h2>Redes sociales</h2></div>
            <form className="form admin-form" onSubmit={(e) => { e.preventDefault(); actions.saveSocialLinks(socialForm) }}>
              {['youtube', 'facebook', 'tiktok', 'instagram', 'discord', 'x'].map((key) => (
                <label className="field" key={key}><span>{key.charAt(0).toUpperCase() + key.slice(1)}</span><input value={socialForm[key] || ''} onChange={(e) => setSocialForm({ ...socialForm, [key]: e.target.value })} placeholder={`https://...`} /></label>
              ))}
              <button className="btn btn--primary" type="submit" disabled={busy}>Guardar redes</button>
            </form>
          </div>
        )}

        {tab === 'community' && (
          <div className="admin-panel">
            <div className="admin-panel__head"><h2>Comentarios y solicitudes</h2></div>
            <h3 className="admin-subtitle">Solicitudes de publicación</h3>
            <div className="admin-list">
              {submissions.map((s) => (
                <div key={s.id} className="admin-item admin-item--stack">
                  <div className="admin-item__main">
                    <strong>{s.title}</strong>
                    <span className="muted">{s.contact || 'Sin contacto'} · {formatDate(s.created_at)} · estado: {s.status}</span>
                    <p>{s.description}</p>
                  </div>
                  <div className="admin-item__actions">
                    <button className="btn btn--ghost btn--sm" onClick={() => actions.updateSubmission(s.id, 'reviewed')}>Marcar revisada</button>
                    <button className="btn btn--ghost btn--sm" onClick={() => actions.updateSubmission(s.id, 'approved')}>Aprobar</button>
                    <button className="btn btn--danger btn--sm" onClick={() => actions.updateSubmission(s.id, 'rejected')}>Rechazar</button>
                  </div>
                </div>
              ))}
              {!submissions.length && <p className="muted">No hay solicitudes.</p>}
            </div>

            <h3 className="admin-subtitle">Comentarios</h3>
            <div className="admin-list">
              {comments.map((c) => {
                const author = profiles.find((p) => p.id === c.user_id)
                const game = games.find((g) => g.id === c.game_id)
                return (
                  <div key={c.id} className="admin-item admin-item--stack">
                    <div className="admin-item__main">
                      <strong>{author?.display_name || 'Usuario'} en {game?.title || 'Juego'}</strong>
                      <span className="muted">{formatDate(c.created_at)} · {c.visible === false ? 'Oculto' : 'Visible'}</span>
                      <p>{c.text}</p>
                    </div>
                    <div className="admin-item__actions">
                      <button className="btn btn--ghost btn--sm" onClick={() => actions.toggleComment(c)}>{c.visible === false ? 'Mostrar' : 'Ocultar'}</button>
                      <button className="btn btn--danger btn--sm" onClick={() => confirm('¿Eliminar comentario?') && actions.deleteComment(c.id)}>Eliminar</button>
                    </div>
                  </div>
                )
              })}
              {!comments.length && <p className="muted">No hay comentarios.</p>}
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="admin-panel">
            <div className="admin-panel__head"><h2>Usuarios</h2></div>
            <div className="admin-list">
              {profiles.map((p) => (
                <div key={p.id} className="admin-item">
                  <div className="admin-item__main">
                    <strong>{p.display_name || p.email || 'Usuario'}</strong>
                    <span className="muted">{p.email || p.id} · rol: {p.role} · estado: {p.status || 'active'}</span>
                  </div>
                  <div className="admin-item__actions">
                    {p.role !== 'admin' ? (
                      <button className="btn btn--ghost btn--sm" onClick={() => actions.setUserRole(p.id, 'admin')}>Hacer admin</button>
                    ) : (
                      <button className="btn btn--ghost btn--sm" onClick={() => actions.setUserRole(p.id, 'user')}>Quitar admin</button>
                    )}
                    {p.status !== 'blocked' ? (
                      <button className="btn btn--danger btn--sm" onClick={() => actions.setUserStatus(p.id, 'blocked')}>Bloquear</button>
                    ) : (
                      <button className="btn btn--ghost btn--sm" onClick={() => actions.setUserStatus(p.id, 'active')}>Activar</button>
                    )}
                  </div>
                </div>
              ))}
              {!profiles.length && <p className="muted">No hay usuarios cargados.</p>}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="admin-panel">
            <div className="admin-panel__head"><h2>Ajustes del portal</h2></div>
            <form className="form admin-form" onSubmit={(e) => { e.preventDefault(); actions.saveSettings(settingsForm) }}>
              <label className="field"><span>Nombre del sitio</span><input value={settingsForm.siteName || ''} onChange={(e) => setSettingsForm({ ...settingsForm, siteName: e.target.value })} /></label>
              <label className="field"><span>Eslogan</span><input value={settingsForm.tagline || ''} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} /></label>
              <label className="field"><span>Título del hero</span><input value={settingsForm.heroTitle || ''} onChange={(e) => setSettingsForm({ ...settingsForm, heroTitle: e.target.value })} /></label>
              <label className="field"><span>Subtítulo del hero</span><textarea rows={3} value={settingsForm.heroSubtitle || ''} onChange={(e) => setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })} /></label>
              <label className="field"><span>Correo de contacto</span><input value={settingsForm.contactEmail || ''} onChange={(e) => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })} /></label>
              <button className="btn btn--primary" type="submit" disabled={busy}>Guardar ajustes</button>
            </form>
          </div>
        )}
      </div>

      <Modal open={!!gameForm} title={gameForm?.id ? 'Editar videojuego' : 'Nuevo videojuego'} onClose={() => setGameForm(null)}>
        {gameForm && (
          <form className="form admin-form" onSubmit={saveGame}>
            <div className="form-grid">
              <label className="field"><span>Título *</span><input value={gameForm.title} onChange={(e) => setGameForm({ ...gameForm, title: e.target.value, slug: gameForm.id ? gameForm.slug : slugify(e.target.value) })} required /></label>
              <label className="field"><span>Slug</span><input value={gameForm.slug} onChange={(e) => setGameForm({ ...gameForm, slug: e.target.value })} /></label>
            </div>
            <label className="field"><span>Descripción corta</span><input value={gameForm.shortDescription} onChange={(e) => setGameForm({ ...gameForm, shortDescription: e.target.value })} /></label>
            <label className="field"><span>Descripción</span><textarea rows={5} value={gameForm.description} onChange={(e) => setGameForm({ ...gameForm, description: e.target.value })} /></label>
            <div className="form-grid">
              <label className="field"><span>Versión</span><input value={gameForm.version} onChange={(e) => setGameForm({ ...gameForm, version: e.target.value })} /></label>
              <label className="field"><span>Estado</span><input value={gameForm.status} onChange={(e) => setGameForm({ ...gameForm, status: e.target.value })} placeholder="Jugable / En desarrollo / Beta" /></label>
            </div>
            <div className="form-grid">
              <label className="field"><span>Plataformas (coma)</span><input value={gameForm.platformsText} onChange={(e) => setGameForm({ ...gameForm, platformsText: e.target.value })} placeholder="PC, Web, Android" /></label>
              <label className="field"><span>Etiquetas (coma)</span><input value={gameForm.tagsText} onChange={(e) => setGameForm({ ...gameForm, tagsText: e.target.value })} placeholder="Acción, Indie" /></label>
            </div>
            <label className="field"><span>URL de portada / imagen</span><input value={gameForm.cover} onChange={(e) => setGameForm({ ...gameForm, cover: e.target.value })} placeholder="/games/covers/mi-juego.svg o https://..." /></label>
            <label className="field"><span>Subir portada</span><input type="file" accept="image/*" onChange={(e) => handleImage(e.target.files?.[0], (v) => setGameForm((f) => ({ ...f, cover: v })))} /></label>
            <div className="form-grid">
              <label className="field"><span>URL JUGAR (solo si funciona)</span><input value={gameForm.playUrl} onChange={(e) => setGameForm({ ...gameForm, playUrl: e.target.value })} placeholder="https://... o /juegos/..." /></label>
              <label className="field"><span>URL DESCARGAR (solo si funciona)</span><input value={gameForm.downloadUrl} onChange={(e) => setGameForm({ ...gameForm, downloadUrl: e.target.value })} placeholder="https://..." /></label>
            </div>
            <div className="form-checks">
              <label className="check"><input type="checkbox" checked={!!gameForm.featured} onChange={(e) => setGameForm({ ...gameForm, featured: e.target.checked })} /> Destacado</label>
              <label className="check"><input type="checkbox" checked={gameForm.visible !== false} onChange={(e) => setGameForm({ ...gameForm, visible: e.target.checked })} /> Visible</label>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn--ghost" onClick={() => setGameForm(null)}>Cancelar</button>
              <button type="submit" className="btn btn--primary" disabled={busy}>Guardar</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!newsForm} title={newsForm?.id ? 'Editar novedad' : 'Nueva novedad'} onClose={() => setNewsForm(null)}>
        {newsForm && (
          <form className="form admin-form" onSubmit={saveNews}>
            <label className="field"><span>Título *</span><input value={newsForm.title} onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })} required /></label>
            <div className="form-grid">
              <label className="field"><span>Etiqueta</span><input value={newsForm.tag} onChange={(e) => setNewsForm({ ...newsForm, tag: e.target.value })} /></label>
              <label className="field"><span>Imagen (URL)</span><input value={newsForm.image} onChange={(e) => setNewsForm({ ...newsForm, image: e.target.value })} /></label>
            </div>
            <label className="field"><span>Subir imagen</span><input type="file" accept="image/*" onChange={(e) => handleImage(e.target.files?.[0], (v) => setNewsForm((f) => ({ ...f, image: v })))} /></label>
            <label className="field"><span>Resumen</span><textarea rows={2} value={newsForm.excerpt} onChange={(e) => setNewsForm({ ...newsForm, excerpt: e.target.value })} /></label>
            <label className="field"><span>Contenido</span><textarea rows={6} value={newsForm.body} onChange={(e) => setNewsForm({ ...newsForm, body: e.target.value })} /></label>
            <label className="check"><input type="checkbox" checked={newsForm.published !== false} onChange={(e) => setNewsForm({ ...newsForm, published: e.target.checked })} /> Publicada</label>
            <div className="form-actions">
              <button type="button" className="btn btn--ghost" onClick={() => setNewsForm(null)}>Cancelar</button>
              <button type="submit" className="btn btn--primary" disabled={busy}>Guardar</button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  )
}
