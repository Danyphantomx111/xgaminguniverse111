import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store/StoreContext'
import { usePageTitle } from '../lib/usePageTitle'
import { resolveAsset, statusTone } from '../lib/format'
import Reveal from '../components/Reveal'
import Icon from '../components/Icon'

export default function Games() {
  usePageTitle('Videojuegos')
  const { games, user } = useStore()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [tag, setTag] = useState('all')

  const visible = useMemo(() => games.filter((g) => g.visible !== false), [games])
  const tags = useMemo(() => [...new Set(visible.flatMap((g) => g.tags || []))], [visible])
  const statuses = useMemo(() => [...new Set(visible.map((g) => g.status).filter(Boolean))], [visible])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return visible.filter((g) => {
      if (status !== 'all' && g.status !== status) return false
      if (tag !== 'all' && !(g.tags || []).includes(tag)) return false
      if (q) {
        const hay = `${g.title} ${g.shortDescription} ${(g.tags || []).join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [visible, query, status, tag])

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow"><span className="eyebrow__dot" aria-hidden="true" />Biblioteca XGU</span>
          <h1>Videojuegos del <span className="text-gradient">universo</span></h1>
          <p className="lead">Explora los proyectos de XGamingUniverse111. Juega los que ya están disponibles y sigue los que vienen en camino.</p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <Reveal className="filters-bar">
            <label className="search-field">
              <Icon name="search" size={18} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar videojuego..." aria-label="Buscar videojuego" />
            </label>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrar por estado">
              <option value="all">Todos los estados</option>
              {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="select" value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Filtrar por etiqueta">
              <option value="all">Todas las etiquetas</option>
              {tags.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Reveal>

          <div className="results-meta">{filtered.length} videojuego{filtered.length === 1 ? '' : 's'}</div>

          <div className="game-grid">
            {filtered.map((game, i) => (
              <Reveal key={game.id} delay={i * 50} className="product-card-wrap">
                <article className="product-card game-card">
                  <Link to={`/juegos/${game.slug}`} className="product-card__media">
                    <img src={resolveAsset(game.cover)} alt={game.title} loading="lazy" />
                    <div className="product-card__badges">
                      {game.featured && <span className="chip chip--glow">Destacado</span>}
                      <span className={`chip chip--status chip--${statusTone(game.status)}`}>{game.status}</span>
                    </div>
                  </Link>
                  <div className="product-card__body">
                    <span className="product-card__category">{(game.tags || []).slice(0, 2).join(' · ') || 'Videojuego'}</span>
                    <h3><Link to={`/juegos/${game.slug}`}>{game.title}</Link></h3>
                    <p className="product-card__desc">{game.shortDescription}</p>
                    <div className="product-card__footer">
                      <span className="meta-pill">v{game.version || '—'}</span>
                      <div className="card-actions">
                        {game.playUrl && <a className="btn btn--primary btn--sm" href={resolveAsset(game.playUrl)} target="_blank" rel="noopener noreferrer"><Icon name="play" size={14} /> Jugar</a>}
                        {game.downloadUrl && (user ? <a className="btn btn--ghost btn--sm" href={resolveAsset(game.downloadUrl)} target="_blank" rel="noopener noreferrer"><Icon name="download" size={14} /> Descargar</a> : <Link className="btn btn--ghost btn--sm" to="/acceso"><Icon name="lock" size={14} /> Descargar</Link>)}
                        {!game.playUrl && !game.downloadUrl && <Link className="btn btn--ghost btn--sm" to={`/juegos/${game.slug}`}>Ver ficha</Link>}
                      </div>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>

          {!filtered.length && (
            <div className="empty-state">
              <Icon name="search" size={28} />
              <h3>No se encontraron videojuegos</h3>
              <p>Prueba con otra búsqueda o filtro.</p>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
