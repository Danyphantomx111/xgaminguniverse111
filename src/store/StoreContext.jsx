import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as api from '../lib/backend'
import { fallbackData } from '../data/fallback'

const StoreContext = createContext(null)

const empty = {
  mode: api.backendMode,
  games: [],
  news: [],
  socialLinks: {},
  settings: {},
  comments: [],
  ratings: [],
  profiles: [],
  submissions: [],
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(empty)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authReady, setAuthReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toasts, setToasts] = useState([])

  const notify = useCallback((message, tone = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    setToasts((current) => [...current, { id, message, tone }])
    window.setTimeout(() => setToasts((current) => current.filter((t) => t.id !== id)), 3400)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, [])

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    try {
      const data = await api.getPublicState()
      const hasGames = Array.isArray(data.games) && data.games.length > 0
      setState((prev) => ({ ...prev, ...(hasGames ? data : { ...fallbackData, ...data, games: fallbackData.games, news: (data.news && data.news.length ? data.news : fallbackData.news), socialLinks: (data.socialLinks && Object.keys(data.socialLinks).length ? data.socialLinks : fallbackData.socialLinks), settings: (data.settings && Object.keys(data.settings).length ? data.settings : fallbackData.settings) }) }))
    } catch (err) {
      setState((prev) => ({ ...prev, ...fallbackData }))
      console.warn('Portal fallback:', err?.message || err)
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  const refreshSession = useCallback(async () => {
    try {
      const session = await api.getSession()
      setUser(session.user || null)
    } catch {
      setUser(null)
    } finally {
      setAuthReady(true)
    }
  }, [])

  useEffect(() => {
    refresh()
    refreshSession()
  }, [refresh, refreshSession])

  const loadAdminData = useCallback(async () => {
    const data = await api.mutation('admin.state', {})
    if (data.db) {
      const db = data.db
      const profiles = db.profiles || db.users || []
      setState((prev) => ({ ...prev, ...db, profiles, mode: data.mode || prev.mode }))
      return { ...db, profiles }
    }
    return data.db
  }, [])

  const run = useCallback(async (fn, successMessage) => {
    setBusy(true)
    try {
      const result = await fn()
      if (successMessage) notify(successMessage)
      await refresh({ silent: true })
      return result
    } catch (err) {
      notify(err.message || 'Ocurrió un error.', 'error')
      throw err
    } finally {
      setBusy(false)
    }
  }, [notify, refresh])

  const auth = useMemo(() => ({
    async register(payload) {
      const u = await run(() => api.register(payload), 'Cuenta creada. Bienvenido a XGU.')
      await refreshSession()
      return u
    },
    async login(payload) {
      const u = await run(() => api.login(payload), 'Sesión iniciada.')
      await refreshSession()
      return u
    },
    async logout() {
      await api.logout()
      setUser(null)
      notify('Sesión cerrada.')
    },
  }), [notify, refreshSession, run])

  const actions = useMemo(() => ({
    refresh,
    loadAdminData,
    async saveGame(game) { return run(() => api.mutation('admin.game.upsert', { game }), 'Videojuego guardado.') },
    async deleteGame(id) { return run(() => api.mutation('admin.game.delete', { id }), 'Videojuego eliminado.') },
    async saveNews(news) { return run(() => api.mutation('admin.news.upsert', { news }), 'Novedad guardada.') },
    async deleteNews(id) { return run(() => api.mutation('admin.news.delete', { id }), 'Novedad eliminada.') },
    async saveSocialLinks(socialLinks) { return run(() => api.mutation('admin.social.update', { socialLinks }), 'Redes sociales actualizadas.') },
    async saveSettings(settings) { return run(() => api.mutation('admin.settings.update', { settings }), 'Ajustes guardados.') },
    async createComment(payload) { return run(() => api.mutation('comment.create', payload), 'Comentario publicado.') },
    async rateGame(payload) { return run(() => api.mutation('rating.upsert', payload), 'Calificación guardada.') },
    async createSubmission(payload) { return run(() => api.mutation('submission.create', payload), 'Solicitud enviada.') },
    async updateProfile(payload) {
      const r = await run(() => api.mutation('profile.update', payload), 'Perfil actualizado.')
      await refreshSession()
      return r
    },
    async changePassword(payload) {
      return run(() => api.mutation('profile.changePassword', payload), 'Contraseña actualizada.')
    },
    async toggleComment(comment) {
      return run(() => api.mutation('admin.comment.toggle', { id: comment.id, visible: !comment.visible }), comment.visible ? 'Comentario ocultado.' : 'Comentario visible.')
    },
    async deleteComment(id) { return run(() => api.mutation('admin.comment.delete', { id }), 'Comentario eliminado.') },
    async updateSubmission(id, status) { return run(() => api.mutation('admin.submission.update', { id, status }), 'Solicitud actualizada.') },
    async setUserRole(id, role) { return run(() => api.mutation('admin.user.role', { id, role }), 'Rol actualizado.') },
    async setUserStatus(id, status) { return run(() => api.mutation('admin.user.status', { id, status }), 'Estado de usuario actualizado.') },
  }), [loadAdminData, refresh, refreshSession, run])

  const helpers = useMemo(() => ({
    getGameBySlug(slug) { return state.games.find((g) => g.slug === slug) || null },
    getGameById(id) { return state.games.find((g) => g.id === id) || null },
    getCommentsForGame(gameId) {
      return state.comments
        .filter((c) => c.game_id === gameId && c.visible !== false)
        .map((c) => ({ ...c, user: state.profiles.find((p) => p.id === c.user_id) || null }))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    },
    getRatingForGame(gameId) {
      const rows = state.ratings.filter((r) => r.game_id === gameId)
      const avg = rows.length ? rows.reduce((s, r) => s + Number(r.value || 0), 0) / rows.length : 0
      return { avg, count: rows.length }
    },
    getUserRating(gameId, userId) {
      return state.ratings.find((r) => r.game_id === gameId && r.user_id === userId)?.value || 0
    },
  }), [state])

  const value = {
    ...state,
    user,
    isAdmin: user?.role === 'admin',
    loading,
    authReady,
    busy,
    toasts,
    notify,
    dismissToast,
    auth,
    actions,
    helpers,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore debe usarse dentro de <StoreProvider>.')
  return ctx
}
