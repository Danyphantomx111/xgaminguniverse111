import { supabase, supabaseConfigured } from './supabase'

const TOKEN_KEY = 'xgu_local_session_token'

export const backendMode = supabaseConfigured ? 'supabase' : 'local'

function getLocalToken() {
  try { return sessionStorage.getItem(TOKEN_KEY) || '' } catch { return '' }
}
function setLocalToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token)
    else sessionStorage.removeItem(TOKEN_KEY)
  } catch {}
}

async function localFetch(path, options = {}) {
  const token = getLocalToken()
  const res = await fetch(`/__local_api__${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Error en modo local.')
  return data
}

function safeUser(user) {
  if (!user) return null
  return {
    id: user.id,
    email: user.email || '',
    display_name: user.user_metadata?.display_name || user.display_name || user.email?.split('@')[0] || 'Usuario',
    avatar_url: user.user_metadata?.avatar_url || user.avatar_url || '',
    bio: user.user_metadata?.bio || user.bio || '',
    role: user.role || user.app_metadata?.role || 'user',
    status: user.status || 'active',
    created_at: user.created_at,
  }
}

export async function getPublicState() {
  if (!supabaseConfigured) return localFetch('/state')
  const [games, news, social, settings, comments, ratings, profiles] = await Promise.all([
    supabase.from('games').select('*').order('created_at', { ascending: false }),
    supabase.from('news').select('*').order('published_at', { ascending: false }),
    supabase.from('social_links').select('*'),
    supabase.from('site_settings').select('*').limit(1).maybeSingle(),
    supabase.from('comments').select('*').eq('visible', true).order('created_at', { ascending: false }),
    supabase.from('ratings').select('*'),
    supabase.from('profiles').select('id,display_name,avatar_url,role,bio,created_at'),
  ])
  const err = [games, news, comments, ratings, profiles].find((r) => r.error)?.error || social.error
  if (err) throw new Error(err.message)
  const socialMap = {}
  for (const row of social.data || []) socialMap[row.key] = row.url
  return {
    mode: 'supabase',
    games: games.data || [],
    news: news.data || [],
    socialLinks: socialMap,
    settings: settings.data || {},
    comments: comments.data || [],
    ratings: ratings.data || [],
    profiles: profiles.data || [],
  }
}

export async function getSession() {
  if (!supabaseConfigured) {
    const data = await localFetch('/auth/me')
    return { user: data.user || null, mode: 'local' }
  }
  const { data } = await supabase.auth.getSession()
  const user = data.session?.user || null
  if (!user) return { user: null, mode: 'supabase' }
  const profile = await getProfile(user.id)
  return { user: { ...safeUser(user), ...(profile || {}), role: profile?.role || 'user' }, mode: 'supabase' }
}

export async function getProfile(userId) {
  if (!supabaseConfigured) return null
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  return data || null
}

export async function register({ email, password, displayName }) {
  if (!supabaseConfigured) {
    const data = await localFetch('/auth/register', { method: 'POST', body: JSON.stringify({ email, password, display_name: displayName }) })
    setLocalToken(data.token)
    return data.user
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  })
  if (error) throw new Error(error.message)
  return safeUser(data.user)
}

export async function login({ email, password }) {
  if (!supabaseConfigured) {
    const data = await localFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
    setLocalToken(data.token)
    return data.user
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.message)
  const profile = await getProfile(data.user.id)
  return { ...safeUser(data.user), ...(profile || {}), role: profile?.role || 'user' }
}

export async function logout() {
  if (!supabaseConfigured) {
    try { await localFetch('/auth/logout', { method: 'POST' }) } catch {}
    setLocalToken('')
    return
  }
  await supabase.auth.signOut()
}

export async function mutation(action, payload = {}) {
  if (!supabaseConfigured) {
    return localFetch('/mutation', { method: 'POST', body: JSON.stringify({ action, payload }) })
  }
  // Supabase-mode mutations map (minimal real path)
  switch (action) {
    case 'comment.create': {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Debes iniciar sesión.')
      const { data, error } = await supabase.from('comments').insert({ game_id: payload.game_id, user_id: user.id, text: payload.text, visible: true }).select().single()
      if (error) throw new Error(error.message)
      return { item: data }
    }
    case 'rating.upsert': {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Debes iniciar sesión.')
      const { error } = await supabase.from('ratings').upsert({ game_id: payload.game_id, user_id: user.id, value: payload.value }, { onConflict: 'game_id,user_id' })
      if (error) throw new Error(error.message)
      return { ok: true }
    }
    case 'submission.create': {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Debes iniciar sesión.')
      const { data, error } = await supabase.from('submissions').insert({ ...payload, user_id: user.id, status: 'pending' }).select().single()
      if (error) throw new Error(error.message)
      return { item: data }
    }
    case 'profile.update': {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Debes iniciar sesión.')
      const { data, error } = await supabase.from('profiles').update({ display_name: payload.display_name, bio: payload.bio, avatar_url: payload.avatar_url }).eq('id', user.id).select().single()
      if (error) throw new Error(error.message)
      return { user: data }
    }
    case 'profile.changePassword': {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Debes iniciar sesión.')
      const next = String(payload.new_password || '')
      const current = String(payload.current_password || '')
      if (next.length < 8) throw new Error('La nueva contraseña debe tener al menos 8 caracteres.')
      if (current) {
        const { error: verifyError } = await supabase.auth.signInWithPassword({ email: user.email, password: current })
        if (verifyError) throw new Error('La contraseña actual no es correcta.')
      }
      const { error } = await supabase.auth.updateUser({ password: next })
      if (error) throw new Error(error.message)
      return { ok: true }
    }
    case 'admin.game.upsert': {
      const row = { ...payload.game }
      if (!row.id) delete row.id
      const q = row.id ? supabase.from('games').update(row).eq('id', row.id) : supabase.from('games').insert(row)
      const { data, error } = await q.select().single()
      if (error) throw new Error(error.message)
      return { item: data }
    }
    case 'admin.game.delete': {
      const { error } = await supabase.from('games').delete().eq('id', payload.id)
      if (error) throw new Error(error.message)
      return { ok: true }
    }
    case 'admin.news.upsert': {
      const row = { ...payload.news }
      if (!row.id) delete row.id
      const q = row.id ? supabase.from('news').update(row).eq('id', row.id) : supabase.from('news').insert(row)
      const { data, error } = await q.select().single()
      if (error) throw new Error(error.message)
      return { item: data }
    }
    case 'admin.news.delete': {
      const { error } = await supabase.from('news').delete().eq('id', payload.id)
      if (error) throw new Error(error.message)
      return { ok: true }
    }
    case 'admin.social.update': {
      const entries = Object.entries(payload.socialLinks || {})
      for (const [key, url] of entries) {
        const { error } = await supabase.from('social_links').upsert({ key, url }, { onConflict: 'key' })
        if (error) throw new Error(error.message)
      }
      return { ok: true }
    }
    case 'admin.settings.update': {
      const { error } = await supabase.from('site_settings').upsert({ id: 1, ...payload.settings })
      if (error) throw new Error(error.message)
      return { ok: true }
    }
    case 'admin.comment.toggle': {
      // expects payload {id, visible}
      const { error } = await supabase.from('comments').update({ visible: payload.visible }).eq('id', payload.id)
      if (error) throw new Error(error.message)
      return { ok: true }
    }
    case 'admin.comment.delete': {
      const { error } = await supabase.from('comments').delete().eq('id', payload.id)
      if (error) throw new Error(error.message)
      return { ok: true }
    }
    case 'admin.submission.update': {
      const { error } = await supabase.from('submissions').update({ status: payload.status }).eq('id', payload.id)
      if (error) throw new Error(error.message)
      return { ok: true }
    }
    case 'admin.user.role': {
      const { error } = await supabase.from('profiles').update({ role: payload.role }).eq('id', payload.id)
      if (error) throw new Error(error.message)
      return { ok: true }
    }
    case 'admin.user.status': {
      const { error } = await supabase.from('profiles').update({ status: payload.status }).eq('id', payload.id)
      if (error) throw new Error(error.message)
      return { ok: true }
    }
    case 'admin.state': {
      const state = await getPublicState()
      const [users, subs] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('submissions').select('*').order('created_at', { ascending: false }),
      ])
      return { ...state, db: { ...state, users: users.data || [], submissions: subs.data || [], comments: (await supabase.from('comments').select('*').order('created_at', { ascending: false })).data || [] } }
    }
    default:
      throw new Error(`Acción no soportada: ${action}`)
  }
}

export async function listSubmissions() {
  if (!supabaseConfigured) {
    const data = await localFetch('/mutation', { method: 'POST', body: JSON.stringify({ action: 'admin.state', payload: {} }) })
    return data.db?.submissions || []
  }
  const { data, error } = await supabase.from('submissions').select('*').order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data || []
}
