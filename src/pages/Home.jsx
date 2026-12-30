import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store/StoreContext'
import { usePageTitle } from '../lib/usePageTitle'
import { resolveAsset, statusTone } from '../lib/format'
import Reveal from '../components/Reveal'
import Icon from '../components/Icon'

const features = [
  { icon: 'gamepad', title: 'Juegos con identidad', text: 'Proyectos creados dentro del universo XGamingUniverse111.' },
  { icon: 'sparkles', title: 'Novedades reales', text: 'Avances, versiones y noticias publicadas desde el portal.' },
  { icon: 'message', title: 'Comunidad activa', text: 'Perfiles, comentarios y calificaciones para la comunidad.' },
  { icon: 'shield', title: 'Portal oficial', text: 'Un solo lugar para jugar, seguir y apoyar los proyectos XGU.' },
]

export default function Home() {
  const { games, news, settings, socialLinks } = useStore()
  usePageTitle('Inicio')

  const visibleGames = games.filter((g) => g.visible !== false)
  const featured = visibleGames.filter((g) => g.featured)
  const heroGame = featured[0] || visibleGames[0] || null
  const list = (featured.length ? featured : visibleGames).slice(0, 4)
  const latestNews = news.filter((n) => n.published !== false).slice(0, 3)
  const socials = [
    { key: 'youtube', label: 'YouTube', icon: 'youtube' },
    { key: 'facebook', label: 'Facebook', icon: 'facebook' },
    { key: 'tiktok', label: 'TikTok', icon: 'tiktok' },
    { key: 'instagram', label: 'Instagram', icon: 'instagram' },
  ].filter((s) => socialLinks?.[s.key])

  return (
    <>
      <section className="hero hero--portal">
        <div className="hero__ambient" aria-hidden="true">
          <span className="orb orb--violet" />
          <span className="orb orb--pink" />
          <span className="orb orb--blue" />
          <span className="hero__grid-lines" />
        </div>
        <div className="container hero__grid">
          <Reveal className="hero__copy">
            <span className="eyebrow"><span className="eyebrow__dot" aria-hidden="true" />Portal oficial XGU</span>
            <h1>
              {settings.heroTitle || 'El universo donde'} <span className="text-gradient">nacen tus juegos.</span>
            </h1>
            <p className="lead">{settings.heroSubtitle || 'Explora videojuegos, sigue novedades y únete a la comunidad de XGamingUniverse111.'}</p>
            <div className="hero__actions">
              <Link to="/juegos" className="btn btn--primary">Explorar videojuegos <Icon name="arrow-right" size={16} /></Link>
              <Link to="/comunidad" className="btn btn--glow">Unirme a la comunidad</Link>
            </div>
            <div className="hero__meta">
              <div><strong>{visibleGames.length}</strong><span>Videojuegos</span></div>
              <div><strong>{latestNews.length}+</strong><span>Novedades</span></div>
              <div><strong>XGU</strong><span>Comunidad</span></div>
            </div>
          </Reveal>

          <Reveal className="hero__visual" delay={120}>
            {heroGame ? (
              <div className="hero-card hero-card--game">
                <div className="hero-card__shine" aria-hidden="true" />
                <div className="hero-card__top">
                  <span className="eyebrow eyebrow--plain">{heroGame.featured ? 'Juego destacado' : 'Videojuego'}</span>
                  <span className={`status-pill status-pill--${statusTone(heroGame.status)}`}>{heroGame.status}</span>
                </div>
                <Link to={`/juegos/${heroGame.slug}`} className="hero-card__media" aria-label={`Ver ${heroGame.title}`}>
                  <img src={resolveAsset(heroGame.cover)} alt={heroGame.title} loading="eager" />
                </Link>
                <div className="hero-card__info">
                  <div>
                    <span className="product-card__category">XGamingUniverse111</span>
                    <h2>{heroGame.title}</h2>
                  </div>
                  <div className="hero-card__price"><span>Versión</span><strong>{heroGame.version || '—'}</strong></div>
                </div>
                <div className="hero-card__actions">
                  {heroGame.playUrl ? <a className="btn btn--primary btn--full" href={heroGame.playUrl} target="_blank" rel="noopener noreferrer"><Icon name="play" size={16} /> Jugar</a> : <Link className="btn btn--primary btn--full" to={`/juegos/${heroGame.slug}`}>Ver juego <Icon name="arrow-right" size={16} /></Link>}
                </div>
                <div className="float-card float-card--one" aria-hidden="true"><Icon name="gamepad" size={15} /><span>Listo para jugar</span></div>
                <div className="float-card float-card--two" aria-hidden="true"><span className="float-card__dot" />Universo XGU</div>
              </div>
            ) : (
              <div className="hero-card hero-card--empty">
                <Icon name="gamepad" size={28} />
                <h2>Próximamente</h2>
                <p>Los videojuegos aparecerán aquí cuando se publiquen desde administración.</p>
                <Link to="/admin" className="btn btn--glow">Ir al panel</Link>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      <section className="trust-strip" aria-label="Pilares">
        <div className="container trust-strip__grid">
          {features.map((item, i) => (
            <Reveal key={item.title} className="trust-item" delay={i * 70}>
              <span className="trust-item__icon"><Icon name={item.icon} size={20} /></span>
              <div><strong>{item.title}</strong><p>{item.text}</p></div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow eyebrow--plain">Biblioteca</span>
              <h2>Videojuegos <span className="text-gradient">destacados</span></h2>
              <p className="section-head__sub">Explora los proyectos del universo XGamingUniverse111.</p>
            </div>
            <Link to="/juegos" className="link-arrow">Ver todos <Icon name="arrow-right" size={16} /></Link>
          </Reveal>
          <div className="game-grid">
            {list.map((game, i) => <GameCard key={game.id} game={game} delay={i * 70} />)}
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container split-feature">
          <Reveal className="split-feature__copy">
            <span className="eyebrow eyebrow--plain">Comunidad</span>
            <h2>Hecho para jugadores y <span className="text-gradient">creadores.</span></h2>
            <p className="lead">Crea tu perfil, comenta, califica juegos y envía tu proyecto para ser publicado en XGamingUniverse111.</p>
            <div className="hero__actions">
              <Link to="/comunidad" className="btn btn--primary">Entrar a la comunidad</Link>
              <Link to="/acceso" className="btn btn--glow">Crear cuenta</Link>
            </div>
          </Reveal>
          <Reveal className="split-feature__panel" delay={120}>
            <div className="glass-panel">
              <div className="glass-panel__row"><Icon name="user" size={18} /><div><strong>Perfiles</strong><span>Identidad dentro del portal.</span></div></div>
              <div className="glass-panel__row"><Icon name="message" size={18} /><div><strong>Comentarios</strong><span>Conversación en cada juego.</span></div></div>
              <div className="glass-panel__row"><Icon name="star" size={18} /><div><strong>Calificaciones</strong><span>Valora los proyectos.</span></div></div>
              <div className="glass-panel__row"><Icon name="upload" size={18} /><div><strong>Solicitudes</strong><span>Envía tu videojuego al portal.</span></div></div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow eyebrow--plain">Novedades</span>
              <h2>Lo último del <span className="text-gradient">universo</span></h2>
            </div>
            <Link to="/novedades" className="link-arrow">Ver novedades <Icon name="arrow-right" size={16} /></Link>
          </Reveal>
          <div className="news-grid">
            {latestNews.map((item, i) => <NewsCard key={item.id} item={item} delay={i * 80} />)}
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <Reveal className="section-head section-head--center">
            <div>
              <span className="eyebrow eyebrow--plain">Redes sociales</span>
              <h2>Sigue el <span className="text-gradient">universo XGU</span></h2>
              <p className="section-head__sub">Canales oficiales para avances, clips y comunidad.</p>
            </div>
          </Reveal>
          <Reveal className="social-grid">
            {socials.length ? socials.map((s) => (
              <a key={s.key} href={socialLinks[s.key]} target="_blank" rel="noopener noreferrer" className="social-card">
                <span className="social-card__icon"><Icon name={s.icon} size={24} /></span>
                <strong>{s.label}</strong>
                <span>Ver canal <Icon name="arrow-right" size={14} /></span>
              </a>
            )) : <p className="muted">Los enlaces sociales se pueden configurar desde administración.</p>}
          </Reveal>
        </div>
      </section>
    </>
  )
}

function GameCard({ game, delay = 0 }) {
  return (
    <Reveal delay={delay} className="product-card-wrap">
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
              {game.playUrl && <a className="btn btn--primary btn--sm" href={game.playUrl} target="_blank" rel="noopener noreferrer"><Icon name="play" size={14} /> Jugar</a>}
              <Link className="btn btn--ghost btn--sm" to={`/juegos/${game.slug}`}>Ver</Link>
            </div>
          </div>
        </div>
      </article>
    </Reveal>
  )
}

function NewsCard({ item, delay = 0 }) {
  return (
    <Reveal delay={delay} className="news-card-wrap">
      <article className="news-card">
        <div className="news-card__top">
          <span className="chip chip--soft">{item.tag || 'Novedad'}</span>
          <time>{new Date(item.published_at || item.created_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
        </div>
        <h3>{item.title}</h3>
        <p className="news-card__excerpt">{item.excerpt}</p>
        <p className="news-card__body">{item.body}</p>
      </article>
    </Reveal>
  )
}
