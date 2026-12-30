import { Link } from 'react-router-dom'
import { useStore } from '../store/StoreContext'
import { usePageTitle } from '../lib/usePageTitle'
import { resolveAsset, statusTone } from '../lib/format'
import Reveal from '../components/Reveal'
import Icon from '../components/Icon'
import GroundView from '../components/GroundView'

const dimensions = [
  {
    id: 'extreme',
    kicker: 'Dimensión 01',
    title: 'EXTREME',
    subtitle: 'THE FUTURE OF GAMING',
    text: 'Tecnología futurista, naves y mundos digitales. El punto de partida donde la velocidad, la visión y la innovación definen el futuro de XGaming.',
    image: `${import.meta.env.BASE_URL}worlds/extreme.svg`,
    accent: 'violet',
  },
  {
    id: 'nexus',
    kicker: 'Dimensión 02',
    title: 'ENTER THE NEXUS',
    subtitle: 'PORTAL DIMENSIONAL',
    text: 'Un portal luminoso que conecta realidades. Energía, partículas y profundidad para cruzar al centro del universo XGU.',
    image: `${import.meta.env.BASE_URL}worlds/nexus.svg`,
    accent: 'magenta',
  },
  {
    id: 'neon',
    kicker: 'Dimensión 03',
    title: 'DIVE INTO NEON VERSE',
    subtitle: 'CYBERPUNK WORLD',
    text: 'Ciudades futuristas, neón y arquitectura tecnológica. Una dimensión donde el pulso digital ilumina cada esquina.',
    image: `${import.meta.env.BASE_URL}worlds/neonverse.svg`,
    accent: 'cyan',
  },
  {
    id: 'cyber',
    kicker: 'Dimensión 04',
    title: 'CYBER NEXUS PORTAL',
    subtitle: 'DIMENSIÓN TECNOLÓGICA',
    text: 'Hologramas, circuitos e inteligencia artificial. La interfaz viva que sostiene la conexión entre mundos y jugadores.',
    image: `${import.meta.env.BASE_URL}worlds/cybernexus.svg`,
    accent: 'blue',
  },
  {
    id: 'crystal',
    kicker: 'Dimensión 05',
    title: 'RISE OF CRYSTAL',
    subtitle: 'UNIVERSO FANTÁSTICO',
    text: 'Montañas cristalinas, energía brillante y paisajes extraordinarios. Un reino donde la fantasía y el poder se elevan.',
    image: `${import.meta.env.BASE_URL}worlds/crystal.svg`,
    accent: 'pink',
  },
]

export default function Home() {
  const { games, news, settings, socialLinks } = useStore()
  usePageTitle('Inicio')

  const visibleGames = games.filter((g) => g.visible !== false)
  const featured = visibleGames.filter((g) => g.featured)
  const heroGame = featured[0] || visibleGames[0] || null
  const list = visibleGames.slice(0, 4)
  const latestNews = news.filter((n) => n.published !== false).slice(0, 3)
  const socials = [
    { key: 'youtube', label: 'YouTube', icon: 'youtube' },
    { key: 'facebook', label: 'Facebook', icon: 'facebook' },
    { key: 'tiktok', label: 'TikTok', icon: 'tiktok' },
    { key: 'instagram', label: 'Instagram', icon: 'instagram' },
  ].filter((s) => socialLinks?.[s.key])

  return (
    <>
      <section className="cine-hero" aria-label="Portada XGamingUniverse111">
        <GroundView className="cine-hero__bg-wrap">
          <div className="cine-hero__bg" aria-hidden="true">
            <img className="cine-hero__space" src={`${import.meta.env.BASE_URL}referencias/universo-espacial-concepto.jpg`} alt="" loading="eager" fetchpriority="high" />
            <div className="cine-hero__overlay" />
            <div className="cine-hero__nebula cine-hero__nebula--a" />
            <div className="cine-hero__nebula cine-hero__nebula--b" />
            <div className="cine-hero__nebula cine-hero__nebula--c" />
            <div className="cine-hero__stars" />
            <div className="cine-hero__stars cine-hero__stars--b" />
            <div className="cine-hero__portal" />
            <div className="cine-hero__planet cine-hero__planet--a" />
            <div className="cine-hero__planet cine-hero__planet--b" />
            <div className="cine-hero__gridfloor" />
            <div className="cine-hero__horizon" />
          </div>
        </GroundView>
        <div className="cine-hero__drag-hint" aria-hidden="true"><span className="cine-hero__drag-dot" />Arrastra para girar la cámara</div>

        <div className="container cine-hero__inner">
          <Reveal className="cine-hero__copy">
            <span className="eyebrow cine-eyebrow"><span className="eyebrow__dot" aria-hidden="true" />Portal oficial de videojuegos</span>
            <p className="cine-kicker">ENTER THE NEXUS</p>
            <h1 className="cine-title">
              <span className="cine-title__brand">XGAMING</span>
              <span className="cine-title__brand">UNIVERSE</span>
              <span className="cine-title__num">111</span>
            </h1>
            <p className="cine-quote">“Donde los universos cobran vida y las aventuras no tienen límites”.</p>
            <div className="hero__actions cine-hero__actions">
              <a href="#dimensiones" className="btn btn--primary">EXPLORE THE UNIVERSE <Icon name="arrow-right" size={16} /></a>
              <Link to="/comunidad" className="btn btn--glow">JOIN THE COMMUNITY</Link>
            </div>
            <div className="cine-hero__stats">
              <div><strong>{visibleGames.length}</strong><span>Mundos jugables</span></div>
              <div><strong>5</strong><span>Dimensiones</span></div>
              <div><strong>XGU</strong><span>Comunidad</span></div>
            </div>
          </Reveal>

          <Reveal className="cine-hero__visual" delay={120}>
            <div className="portal-frame">
              <div className="portal-frame__ring portal-frame__ring--outer" aria-hidden="true" />
              <div className="portal-frame__ring portal-frame__ring--mid" aria-hidden="true" />
              <div className="portal-frame__ring portal-frame__ring--inner" aria-hidden="true" />
              <div className="portal-frame__core">
                <img src={`${import.meta.env.BASE_URL}worlds/nexus.svg`} alt="Portal dimensional Enter The Nexus" loading="eager" />
                <div className="portal-frame__label">
                  <span>ENTER THE NEXUS</span>
                  <strong>PORTAL ACTIVO</strong>
                </div>
              </div>
              {heroGame && (
                <Link to={`/juegos/${heroGame.slug}`} className="portal-frame__featured">
                  <span className="portal-frame__featured-tag">JUEGO DESTACADO</span>
                  <span className="portal-frame__featured-name">{heroGame.title}</span>
                  <span className="portal-frame__featured-cta">Ver juego <Icon name="arrow-right" size={14} /></span>
                </Link>
              )}
            </div>
          </Reveal>
        </div>

        <a className="cine-scroll" href="#dimensiones" aria-label="Bajar a dimensiones">
          <span>SCROLL</span>
          <span className="cine-scroll__line" />
        </a>
      </section>

      <section className="dimensions-intro section" id="dimensiones">
        <div className="container">
          <Reveal className="section-head section-head--center">
            <div>
              <span className="eyebrow eyebrow--plain">Universos XGU</span>
              <h2>Cinco dimensiones. <span className="text-gradient">Un solo universo.</span></h2>
              <p className="section-head__sub">Cada mundo tiene su propia energía, historia y atmósfera. Desplázate y descubre el universo XGamingUniverse111.</p>
            </div>
          </Reveal>
        </div>

        <div className="dimensions-list">
          {dimensions.map((world, i) => (
            <Reveal key={world.id} className={`world-block world-block--${world.accent} ${i % 2 === 1 ? 'world-block--reverse' : ''}`} delay={0}>
              <div className="world-block__media">
                <img src={world.image} alt={`${world.title} - ${world.subtitle}`} loading="lazy" />
                <div className="world-block__media-overlay" />
                <div className="world-block__kicker-mobile">{world.kicker}</div>
              </div>
              <div className="world-block__content">
                <span className="eyebrow eyebrow--plain">{world.kicker}</span>
                <p className="world-block__subtitle">{world.subtitle}</p>
                <h2 className="world-block__title">{world.title}</h2>
                <p className="world-block__text">{world.text}</p>
                <a href="#catalogo" className="link-arrow">Ver videojuegos <Icon name="arrow-right" size={16} /></a>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section section--alt" id="catalogo">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow eyebrow--plain">Catálogo</span>
              <h2>Videojuegos del <span className="text-gradient">universo</span></h2>
              <p className="section-head__sub">Entra, juega y sigue la evolución de cada proyecto.</p>
            </div>
            <Link to="/juegos" className="link-arrow">Ver todos <Icon name="arrow-right" size={16} /></Link>
          </Reveal>
          <div className="game-grid">
            {list.map((game, i) => <GameCard key={game.id} game={game} delay={i * 70} />)}
          </div>
        </div>
      </section>

      <section className="section community-cta">
        <div className="container split-feature">
          <Reveal className="split-feature__copy">
            <span className="eyebrow eyebrow--plain">Comunidad</span>
            <h2>Únete al <span className="text-gradient">Nexus</span></h2>
            <p className="lead">Crea tu perfil, comenta, califica videojuegos y sigue los próximos lanzamientos de XGamingUniverse111.</p>
            <div className="hero__actions">
              <Link to="/comunidad" className="btn btn--primary">Entrar a la comunidad</Link>
              <Link to="/acceso" className="btn btn--glow">Crear cuenta</Link>
            </div>
          </Reveal>
          <Reveal className="split-feature__panel" delay={120}>
            <div className="glass-panel">
              <div className="glass-panel__row"><Icon name="user" size={18} /><div><strong>Perfiles</strong><span>Tu identidad dentro del universo XGU.</span></div></div>
              <div className="glass-panel__row"><Icon name="message" size={18} /><div><strong>Comentarios</strong><span>Habla de cada juego con la comunidad.</span></div></div>
              <div className="glass-panel__row"><Icon name="star" size={18} /><div><strong>Calificaciones</strong><span>Valora y apoya cada proyecto.</span></div></div>
              <div className="glass-panel__row"><Icon name="news" size={18} /><div><strong>Novedades</strong><span>Sigue avances y lanzamientos.</span></div></div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow eyebrow--plain">Novedades</span>
              <h2>Señales del <span className="text-gradient">universo</span></h2>
            </div>
            <Link to="/novedades" className="link-arrow">Ver novedades <Icon name="arrow-right" size={16} /></Link>
          </Reveal>
          <div className="news-grid">
            {latestNews.map((item, i) => <NewsCard key={item.id} item={item} delay={i * 80} />)}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section-head section-head--center">
            <div>
              <span className="eyebrow eyebrow--plain">Redes sociales</span>
              <h2>Sigue la señal <span className="text-gradient">XGU</span></h2>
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
              {game.playUrl && <a className="btn btn--primary btn--sm" href={resolveAsset(game.playUrl)} target="_blank" rel="noopener noreferrer"><Icon name="play" size={14} /> Jugar</a>}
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
