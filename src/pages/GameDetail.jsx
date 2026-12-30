import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../store/StoreContext'
import { usePageTitle } from '../lib/usePageTitle'
import { resolveAsset, statusTone, formatDate } from '../lib/format'
import Reveal from '../components/Reveal'
import Icon from '../components/Icon'
import NotFound from './NotFound'

export default function GameDetail() {
  const { slug } = useParams()
  const { helpers, user, actions, busy } = useStore()
  const game = helpers.getGameBySlug(slug)
  usePageTitle(game?.title || 'Videojuego')

  const [comment, setComment] = useState('')
  const [rating, setRating] = useState(0)

  if (!game || game.visible === false) return <NotFound title="Juego no encontrado" message="Este videojuego no existe o no está disponible." backTo="/juegos" backLabel="Volver a videojuegos" />

  const comments = helpers.getCommentsForGame(game.id)
  const ratingInfo = helpers.getRatingForGame(game.id)
  const myRating = user ? helpers.getUserRating(game.id, user.id) : 0

  const submitComment = async (e) => {
    e.preventDefault()
    if (!comment.trim()) return
    await actions.createComment({ game_id: game.id, text: comment.trim() })
    setComment('')
  }

  const submitRating = async (value) => {
    setRating(value)
    await actions.rateGame({ game_id: game.id, value })
  }

  return (
    <>
      <section className="page-hero page-hero--game">
        <div className="container breadcrumbs">
          <Link to="/juegos">Videojuegos</Link><span>/</span><span>{game.title}</span>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container game-detail">
          <Reveal className="game-detail__media">
            <div className="game-cover">
              <img src={resolveAsset(game.cover)} alt={game.title} />
            </div>
          </Reveal>

          <Reveal className="game-detail__info" delay={100}>
            <div className="detail-badges">
              {game.featured && <span className="chip chip--glow">Destacado</span>}
              <span className={`chip chip--status chip--${statusTone(game.status)}`}>{game.status}</span>
            </div>
            <span className="eyebrow eyebrow--plain">{(game.tags || []).join(' · ') || 'Videojuego'}</span>
            <h1>{game.title}</h1>
            <p className="lead">{game.shortDescription}</p>

            <div className="detail-meta">
              <div><span>Versión</span><strong>{game.version || '—'}</strong></div>
              <div><span>Estado</span><strong>{game.status || '—'}</strong></div>
              <div><span>Plataformas</span><strong>{(game.platforms || []).join(', ') || '—'}</strong></div>
              <div><span>Calificación</span><strong>{ratingInfo.count ? `${ratingInfo.avg.toFixed(1)} / 5 (${ratingInfo.count})` : 'Sin calificaciones'}</strong></div>
            </div>

            <div className="hero__actions">
              {game.playUrl ? (
                <a className="btn btn--primary" href={resolveAsset(game.playUrl)} target="_blank" rel="noopener noreferrer"><Icon name="play" size={16} /> Jugar</a>
              ) : (
                <button className="btn btn--ghost" disabled title="No hay versión jugable disponible todavía">Jugar (no disponible)</button>
              )}
              {game.downloadUrl ? (
                user ? (
                  <a className="btn btn--glow" href={resolveAsset(game.downloadUrl)} target="_blank" rel="noopener noreferrer"><Icon name="download" size={16} /> Descargar</a>
                ) : (
                  <Link className="btn btn--glow" to="/acceso"><Icon name="lock" size={16} /> Inicia sesión para descargar</Link>
                )
              ) : (
                <button className="btn btn--ghost" disabled title="No hay descarga disponible todavía">Descargar (no disponible)</button>
              )}
            </div>

            <div className="detail-block">
              <h3>Sobre este juego</h3>
              <p>{game.description}</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container community-split">
          <Reveal className="panel">
            <div className="panel__head">
              <div><span className="eyebrow eyebrow--plain">Comunidad</span><h2>Califica este juego</h2></div>
            </div>
            {user ? (
              <div className="rating-picker">
                {[1,2,3,4,5].map((v) => (
                  <button key={v} type="button" className={`star-btn ${(rating || myRating) >= v ? 'is-active' : ''}`} onClick={() => submitRating(v)} aria-label={`${v} estrellas`} disabled={busy}>
                    <Icon name="star" size={26} />
                  </button>
                ))}
                <span className="muted">{myRating ? `Tu calificación: ${myRating}/5` : 'Elige una calificación'}</span>
              </div>
            ) : (
              <p className="muted"> <Link to="/acceso" className="text-link">Inicia sesión</Link> para calificar este juego.</p>
            )}
          </Reveal>

          <Reveal className="panel" delay={100}>
            <div className="panel__head">
              <div><span className="eyebrow eyebrow--plain">Comentarios</span><h2>Conversación</h2></div>
              <span className="muted">{comments.length} comentario{comments.length === 1 ? '' : 's'}</span>
            </div>

            {user ? (
              <form className="comment-form" onSubmit={submitComment}>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Escribe un comentario respetuoso..." maxLength={500} rows={3} />
                <div className="comment-form__footer">
                  <span className="muted">{comment.length}/500</span>
                  <button className="btn btn--primary btn--sm" type="submit" disabled={busy || !comment.trim()}><Icon name="send" size={14} /> Publicar</button>
                </div>
              </form>
            ) : (
              <p className="muted"><Link to="/acceso" className="text-link">Inicia sesión</Link> para comentar.</p>
            )}

            <div className="comments-list">
              {comments.length ? comments.map((c) => (
                <article key={c.id} className="comment">
                  <div className="comment__avatar">{(c.user?.display_name || 'U').slice(0, 1).toUpperCase()}</div>
                  <div className="comment__body">
                    <div className="comment__meta"><strong>{c.user?.display_name || 'Usuario'}</strong><span>{formatDate(c.created_at)}</span></div>
                    <p>{c.text}</p>
                  </div>
                </article>
              )) : <p className="muted">Aún no hay comentarios. Sé el primero.</p>}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}
