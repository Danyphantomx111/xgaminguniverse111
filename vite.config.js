import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const DB_PATH = path.resolve('data/local-db.json')

function readDb() {
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'))
}
function writeDb(db) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2))
}
function uid(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`
}
function now() {
  return new Date().toISOString()
}
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}
function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':')
  if (!salt || !hash) return false
  const test = crypto.scryptSync(password, salt, 64).toString('hex')
  try { return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex')) } catch { return false }
}
function safeUser(user) {
  if (!user) return null
  const { password_hash, ...rest } = user
  return rest
}
function getToken(req) {
  const h = req.headers['authorization'] || ''
  if (h.startsWith('Bearer ')) return h.slice(7)
  return null
}
function authUser(db, req) {
  const token = getToken(req)
  if (!token) return null
  const session = db.sessions.find((s) => s.token === token)
  if (!session) return null
  return db.users.find((u) => u.id === session.user_id) || null
}
function requireAdmin(user) {
  if (!user || user.role !== 'admin') {
    const err = new Error('No autorizado')
    err.status = 403
    throw err
  }
}
function json(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}
async function readBody(req) {
  let data = ''
  for await (const chunk of req) data += chunk
  if (!data) return {}
  try { return JSON.parse(data) } catch { return {} }
}

function localApiHandler() {
  return async (req, res, next) => {
        if (!req.url?.startsWith('/__local_api__')) return next()
        try {
          const db = readDb()
          const url = new URL(req.url, 'http://127.0.0.1')
          const p = url.pathname.replace('/__local_api__', '') || '/'
          const me = authUser(db, req)

          if (req.method === 'GET' && p === '/state') {
            return json(res, 200, {
              mode: 'local',
              games: db.games,
              news: db.news,
              socialLinks: db.socialLinks,
              settings: db.settings,
              comments: db.comments.filter((c) => c.visible !== false),
              ratings: db.ratings,
              profiles: db.users.map(safeUser).map((u) => ({ id: u.id, display_name: u.display_name, avatar_url: u.avatar_url, role: u.role, bio: u.bio || '', created_at: u.created_at })),
            })
          }

          if (req.method === 'GET' && p === '/auth/me') {
            return json(res, 200, { user: safeUser(me), mode: 'local' })
          }

          if (req.method === 'POST' && p === '/auth/register') {
            const body = await readBody(req)
            const email = String(body.email || '').trim().toLowerCase()
            const password = String(body.password || '')
            const display_name = String(body.display_name || '').trim() || email.split('@')[0]
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res, 400, { error: 'Correo inválido.' })
            if (password.length < 6) return json(res, 400, { error: 'La contraseña debe tener al menos 6 caracteres.' })
            if (db.users.some((u) => u.email === email)) return json(res, 400, { error: 'Ese correo ya está registrado.' })
            const user = { id: uid('usr'), email, password_hash: hashPassword(password), display_name, avatar_url: '', bio: '', role: 'user', status: 'active', created_at: now() }
            db.users.push(user)
            const token = crypto.randomBytes(24).toString('hex')
            db.sessions.push({ token, user_id: user.id, created_at: now() })
            writeDb(db)
            return json(res, 200, { user: safeUser(user), token })
          }

          if (req.method === 'POST' && p === '/auth/login') {
            const body = await readBody(req)
            const email = String(body.email || '').trim().toLowerCase()
            const password = String(body.password || '')
            const user = db.users.find((u) => u.email === email)
            if (!user || !verifyPassword(password, user.password_hash)) return json(res, 400, { error: 'Correo o contraseña incorrectos.' })
            if (user.status === 'blocked') return json(res, 403, { error: 'Esta cuenta está bloqueada.' })
            const token = crypto.randomBytes(24).toString('hex')
            db.sessions.push({ token, user_id: user.id, created_at: now() })
            writeDb(db)
            return json(res, 200, { user: safeUser(user), token })
          }

          if (req.method === 'POST' && p === '/auth/logout') {
            const token = getToken(req)
            db.sessions = db.sessions.filter((s) => s.token !== token)
            writeDb(db)
            return json(res, 200, { ok: true })
          }

          if (req.method === 'POST' && p === '/mutation') {
            const body = await readBody(req)
            const action = body.action
            const payload = body.payload || {}
            const pub = ['comment.create', 'rating.upsert', 'submission.create', 'profile.update', 'profile.changePassword']
            const admin = action?.startsWith('admin.')
            const needsAuth = pub.includes(action) || admin
            if (needsAuth && !me) return json(res, 401, { error: 'Debes iniciar sesión.' })
            if (admin) requireAdmin(me)

            const touch = () => { db.settings.updated_at = now() }

            switch (action) {
              case 'comment.create': {
                const text = String(payload.text || '').trim()
                if (!text) return json(res, 400, { error: 'El comentario no puede estar vacío.' })
                if (text.length > 500) return json(res, 400, { error: 'El comentario es demasiado largo.' })
                const comment = { id: uid('cmt'), game_id: payload.game_id, user_id: me.id, text, visible: true, created_at: now() }
                db.comments.push(comment)
                writeDb(db); return json(res, 200, { item: comment })
              }
              case 'rating.upsert': {
                const value = Math.max(1, Math.min(5, Number(payload.value || 0)))
                const existing = db.ratings.find((r) => r.game_id === payload.game_id && r.user_id === me.id)
                if (existing) existing.value = value
                else db.ratings.push({ id: uid('rat'), game_id: payload.game_id, user_id: me.id, value, created_at: now() })
                writeDb(db); return json(res, 200, { ok: true })
              }
              case 'submission.create': {
                const item = { id: uid('sub'), user_id: me.id, title: String(payload.title || '').trim(), description: String(payload.description || '').trim(), contact: String(payload.contact || '').trim(), status: 'pending', created_at: now() }
                if (!item.title) return json(res, 400, { error: 'El título es obligatorio.' })
                db.submissions.push(item); writeDb(db); return json(res, 200, { item })
              }
              case 'profile.update': {
                me.display_name = String(payload.display_name || me.display_name).trim().slice(0, 40) || me.display_name
                me.bio = String(payload.bio || '').trim().slice(0, 180)
                me.avatar_url = String(payload.avatar_url || '').trim()
                writeDb(db); return json(res, 200, { user: safeUser(me) })
              }
              case 'profile.changePassword': {
                const current = String(payload.current_password || '')
                const next = String(payload.new_password || '')
                if (!verifyPassword(current, me.password_hash)) return json(res, 400, { error: 'La contraseña actual no es correcta.' })
                if (next.length < 8) return json(res, 400, { error: 'La nueva contraseña debe tener al menos 8 caracteres.' })
                me.password_hash = hashPassword(next)
                writeDb(db); return json(res, 200, { ok: true })
              }
              case 'admin.game.upsert': {
                const g = payload.game || {}
                if (!String(g.title || '').trim()) return json(res, 400, { error: 'El título es obligatorio.' })
                const item = {
                  id: g.id || uid('game'),
                  title: String(g.title || '').trim(),
                  slug: String(g.slug || '').trim(),
                  shortDescription: String(g.shortDescription || '').trim(),
                  description: String(g.description || '').trim(),
                  cover: String(g.cover || '').trim(),
                  gallery: Array.isArray(g.gallery) ? g.gallery.filter(Boolean) : [],
                  version: String(g.version || '').trim(),
                  status: String(g.status || 'En desarrollo'),
                  platforms: Array.isArray(g.platforms) ? g.platforms : [],
                  tags: Array.isArray(g.tags) ? g.tags : [],
                  playUrl: String(g.playUrl || '').trim(),
                  downloadUrl: String(g.downloadUrl || '').trim(),
                  featured: Boolean(g.featured),
                  visible: g.visible !== false,
                  created_at: g.created_at || now(),
                  updated_at: now(),
                }
                const idx = db.games.findIndex((x) => x.id === item.id)
                if (idx >= 0) db.games[idx] = item; else db.games.unshift(item)
                touch(); writeDb(db); return json(res, 200, { item })
              }
              case 'admin.game.delete': {
                db.games = db.games.filter((g) => g.id !== payload.id)
                db.comments = db.comments.filter((c) => c.game_id !== payload.id)
                db.ratings = db.ratings.filter((r) => r.game_id !== payload.id)
                touch(); writeDb(db); return json(res, 200, { ok: true })
              }
              case 'admin.news.upsert': {
                const n = payload.news || {}
                if (!String(n.title || '').trim()) return json(res, 400, { error: 'El título es obligatorio.' })
                const item = {
                  id: n.id || uid('news'),
                  title: String(n.title || '').trim(),
                  excerpt: String(n.excerpt || '').trim(),
                  body: String(n.body || '').trim(),
                  tag: String(n.tag || 'Actualización').trim(),
                  image: String(n.image || '').trim(),
                  published: n.published !== false,
                  published_at: n.published_at || now(),
                  created_at: n.created_at || now(),
                }
                const idx = db.news.findIndex((x) => x.id === item.id)
                if (idx >= 0) db.news[idx] = item; else db.news.unshift(item)
                touch(); writeDb(db); return json(res, 200, { item })
              }
              case 'admin.news.delete': {
                db.news = db.news.filter((n) => n.id !== payload.id)
                touch(); writeDb(db); return json(res, 200, { ok: true })
              }
              case 'admin.social.update': {
                db.socialLinks = { ...db.socialLinks, ...(payload.socialLinks || {}) }
                touch(); writeDb(db); return json(res, 200, { socialLinks: db.socialLinks })
              }
              case 'admin.settings.update': {
                db.settings = { ...db.settings, ...(payload.settings || {}), updated_at: now() }
                writeDb(db); return json(res, 200, { settings: db.settings })
              }
              case 'admin.comment.toggle': {
                const c = db.comments.find((x) => x.id === payload.id)
                if (c) c.visible = !c.visible
                writeDb(db); return json(res, 200, { ok: true })
              }
              case 'admin.comment.delete': {
                db.comments = db.comments.filter((x) => x.id !== payload.id)
                writeDb(db); return json(res, 200, { ok: true })
              }
              case 'admin.submission.update': {
                const s = db.submissions.find((x) => x.id === payload.id)
                if (s) s.status = payload.status || s.status
                writeDb(db); return json(res, 200, { ok: true })
              }
              case 'admin.user.role': {
                const u = db.users.find((x) => x.id === payload.id)
                if (!u) return json(res, 404, { error: 'Usuario no encontrado.' })
                if (u.id === me.id) return json(res, 400, { error: 'No puedes cambiar tu propio rol aquí.' })
                u.role = payload.role === 'admin' ? 'admin' : 'user'
                writeDb(db); return json(res, 200, { ok: true })
              }
              case 'admin.user.status': {
                const u = db.users.find((x) => x.id === payload.id)
                if (!u) return json(res, 404, { error: 'Usuario no encontrado.' })
                if (u.id === me.id) return json(res, 400, { error: 'No puedes bloquear tu propia cuenta.' })
                u.status = payload.status === 'blocked' ? 'blocked' : 'active'
                writeDb(db); return json(res, 200, { ok: true })
              }
              case 'admin.state': {
                return json(res, 200, { mode: 'local', db: { ...db, users: db.users.map(safeUser) } })
              }
              default:
                return json(res, 400, { error: `Acción no soportada: ${action}` })
            }
          }

          return json(res, 404, { error: 'Ruta local no encontrada.' })
        } catch (err) {
          return json(res, err.status || 500, { error: err.message || 'Error interno local.' })
        }
      }
}

function localApiPlugin() {
  const handler = localApiHandler()
  return {
    name: 'xgu-local-api',
    configureServer(server) { server.middlewares.use(handler) },
    configurePreviewServer(server) { server.middlewares.use(handler) },
  }
}

const base = process.env.GITHUB_PAGES === 'true' ? '/xgaminguniverse111/' : '/'

export default defineConfig({
  base,
  plugins: [react(), localApiPlugin()],
  server: { host: '127.0.0.1', port: 4173 },
  preview: { host: '127.0.0.1', port: 4188, strictPort: true },
})
