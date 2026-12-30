import { useStore } from '../store/StoreContext'
import { usePageTitle } from '../lib/usePageTitle'
import { resolveAsset, formatDate } from '../lib/format'
import Reveal from '../components/Reveal'
import Icon from '../components/Icon'

export default function News() {
  usePageTitle('Novedades')
  const { news } = useStore()
  const items = news.filter((n) => n.published !== false)

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow"><span className="eyebrow__dot" aria-hidden="true" />Novedades</span>
          <h1>Noticias del <span className="text-gradient">universo</span></h1>
          <p className="lead">Avances, lanzamientos y actualizaciones de XGamingUniverse111.</p>
        </div>
      </section>
      <section className="section section--tight">
        <div className="container news-list">
          {items.map((item, i) => (
            <Reveal key={item.id} delay={i * 60}>
              <article className="news-article">
                {item.image ? <div className="news-article__media"><img src={resolveAsset(item.image)} alt={item.title} loading="lazy" /></div> : null}
                <div className="news-article__body">
                  <div className="news-card__top">
                    <span className="chip chip--soft">{item.tag || 'Novedad'}</span>
                    <time>{formatDate(item.published_at || item.created_at)}</time>
                  </div>
                  <h2>{item.title}</h2>
                  <p className="news-article__excerpt">{item.excerpt}</p>
                  <p className="news-article__text">{item.body}</p>
                </div>
              </article>
            </Reveal>
          ))}
          {!items.length && (
            <div className="empty-state">
              <Icon name="news" size={28} />
              <h3>No hay novedades publicadas</h3>
              <p>Las noticias aparecerán aquí cuando se publiquen desde administración.</p>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
