import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useStore } from '../store/StoreContext'
import { cn } from '../lib/format'
import Logo from './Logo'
import Icon from './Icon'

const nav = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/juegos', label: 'Videojuegos' },
  { to: '/novedades', label: 'Novedades' },
  { to: '/comunidad', label: 'Comunidad' },
  { to: '/nosotros', label: 'Nosotros' },
]

export default function Header() {
  const { user, isAdmin } = useStore()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => { setOpen(false) }, [location.pathname])

  return (
    <header className={cn('site-header', scrolled && 'is-scrolled')}>
      <div className="announce announce--logo" aria-label="XGamingUniverse111">
        <div className="announce__logo" aria-hidden="true">
          <span className="announce__wordmark">
            <span className="x-wrap">
              <span className="x-mark">X</span>
              <span className="x-slash" />
              <span className="x-trail x-trail--a" />
              <span className="x-trail x-trail--b" />
            </span>
            <span className="announce__rest">GamingUniverse</span>
          </span>
          <span className="announce__digits">
            <span className="digit-wrap">
              <span className="digit digit--1">1</span>
              <span className="digit-spark" />
            </span>
            <span className="digit-wrap">
              <span className="digit digit--2">1</span>
              <span className="digit-spark" />
            </span>
            <span className="digit-wrap">
              <span className="digit digit--3">1</span>
              <span className="digit-spark" />
            </span>
          </span>
        </div>
        <span className="sr-only">XGamingUniverse111</span>
      </div>
      <div className="container header__inner">
        <Link to="/" className="brand" aria-label="Ir al inicio de XGamingUniverse111">
          <span className="brand__mark"><Logo /></span>
          <span className="brand__text">
            <strong>XGAMING</strong>
            <span>UNIVERSE <b>111</b></span>
          </span>
        </Link>

        <nav className="nav-desktop" aria-label="Principal">
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => cn('nav-link', isActive && 'is-active')}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="header__actions">
          {user ? (
            <Link to={isAdmin ? '/admin' : '/perfil'} className="btn btn--glow btn--sm header__admin">
              <Icon name={isAdmin ? 'settings' : 'user'} size={16} />
              <span>{isAdmin ? 'Administración' : 'Mi perfil'}</span>
            </Link>
          ) : (
            <Link to="/acceso" className="btn btn--glow btn--sm header__admin">
              <Icon name="user" size={16} />
              <span>Acceder</span>
            </Link>
          )}
          <button type="button" className="menu-toggle" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((v) => !v)}>
            <Icon name={open ? 'close' : 'menu'} size={22} />
          </button>
        </div>
      </div>

      <div id="mobile-menu" className={cn('mobile-menu', open && 'is-open')}>
        <nav className="mobile-menu__inner container" aria-label="Principal móvil">
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => cn('mobile-link', isActive && 'is-active')} onClick={() => setOpen(false)}>
              <span>{item.label}</span>
              <Icon name="arrow-right" size={16} aria-hidden="true" />
            </NavLink>
          ))}
          <Link to={user ? (isAdmin ? '/admin' : '/perfil') : '/acceso'} className="btn btn--primary mobile-menu__admin" onClick={() => setOpen(false)}>
            <Icon name={isAdmin ? 'settings' : 'user'} size={16} />
            <span>{user ? (isAdmin ? 'Administración' : 'Mi perfil') : 'Acceder / Registrarse'}</span>
          </Link>
        </nav>
      </div>
    </header>
  )
}
