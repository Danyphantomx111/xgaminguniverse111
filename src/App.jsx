import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { StoreProvider, useStore } from './store/StoreContext'
import Header from './components/Header'
import Footer from './components/Footer'
import ScrollToTop from './components/ScrollToTop'
import Toaster from './components/Toaster'
import Home from './pages/Home'
import Games from './pages/Games'
import GameDetail from './pages/GameDetail'
import News from './pages/News'
import About from './pages/About'
import Community from './pages/Community'
import Auth from './pages/Auth'
import Profile from './pages/Profile'
import NotFound from './pages/NotFound'

const Admin = lazy(() => import('./pages/Admin'))

function PageLoader() {
  return (
    <div className="page-loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>Cargando...</span>
    </div>
  )
}

function ProtectedRoute({ children, admin = false }) {
  const { user, authReady, loading } = useStore()
  const location = useLocation()
  if (!authReady || loading) return <PageLoader />
  if (!user) return <Navigate to="/acceso" replace state={{ from: location.pathname }} />
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />
  return children
}

function AnimatedRoutes() {
  const location = useLocation()
  return (
    <div key={location.pathname} className="page-transition">
      <Suspense fallback={<PageLoader />}>
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/juegos" element={<Games />} />
          <Route path="/juegos/:slug" element={<GameDetail />} />
          <Route path="/novedades" element={<News />} />
          <Route path="/comunidad" element={<Community />} />
          <Route path="/nosotros" element={<About />} />
          <Route path="/acceso" element={<Auth />} />
          <Route path="/perfil" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute admin><Admin /></ProtectedRoute>} />
          <Route path="/inicio" element={<Navigate to="/" replace />} />
          <Route path="/tienda" element={<Navigate to="/juegos" replace />} />
          <Route path="/catalogo" element={<Navigate to="/juegos" replace />} />
          <Route path="/categorias" element={<Navigate to="/juegos" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <ScrollToTop />
        <div className="app">
          <a className="skip-link" href="#contenido">Saltar al contenido</a>
          <Header />
          <main id="contenido" className="site-main" tabIndex={-1}>
            <AnimatedRoutes />
          </main>
          <Footer />
          <Toaster />
        </div>
      </BrowserRouter>
    </StoreProvider>
  )
}
