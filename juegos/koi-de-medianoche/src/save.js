// Guardado local confiable con migración desde el arcade original (koi-jardin-v2).

import { SAVE_KEY, LEGACY_KEY, MISSIONS, SKINS, ACCESSORIES } from './config.js'

export function defaultSave() {
  return {
    version: 3,
    missionIndex: 0,
    completedMissions: [],
    lanterns: 0,
    score: 0,
    bestScore: 0,
    coins: 0,
    pets: 3,
    inventory: [],
    memories: [],
    achievements: [],
    rescued: [],
    unlockedSkins: ['kohaku'],
    unlockedAccessories: ['none'],
    skin: 'kohaku',
    accessory: 'none',
    size: 1,
    glow: true,
    settings: { volume: 0.7, muted: false, quality: 'medium', sensitivity: 1, reducedMotion: false },
    playtime: 0,
    legacyBest: 0,
  }
}

function readJson(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** Carga progreso v3; si no existe, migra lo recuperable de v2 sin borrarlo. */
export function loadSave() {
  const base = defaultSave()
  const cur = readJson(SAVE_KEY)
  if (cur && typeof cur === 'object' && cur.version === 3) {
    return {
      ...base,
      ...cur,
      settings: { ...base.settings, ...(cur.settings || {}) },
      missionIndex: Math.max(0, Math.min(MISSIONS.length, Number(cur.missionIndex) || 0)),
      completedMissions: Array.isArray(cur.completedMissions) ? cur.completedMissions : [],
      inventory: Array.isArray(cur.inventory) ? cur.inventory : [],
      memories: Array.isArray(cur.memories) ? cur.memories : [],
      achievements: Array.isArray(cur.achievements) ? cur.achievements : [],
      rescued: Array.isArray(cur.rescued) ? cur.rescued : [],
      unlockedSkins: Array.isArray(cur.unlockedSkins) && cur.unlockedSkins.length ? cur.unlockedSkins : ['kohaku'],
      unlockedAccessories: Array.isArray(cur.unlockedAccessories) && cur.unlockedAccessories.length ? cur.unlockedAccessories : ['none'],
    }
  }
  const legacy = readJson(LEGACY_KEY) || {}
  base.legacyBest = Number(legacy.best || legacy.bestScore || 0) || 0
  base.bestScore = base.legacyBest
  base.coins = Number(legacy.coins || 0) || 0
  if (legacy.theme === 'medianoche' || !legacy.theme) base.skin = 'kohaku'
  return base
}

export function persist(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}

/** Nueva partida: conserva preferencias, desbloqueos y mejor marca anterior. */
export function newGameSave(previous) {
  const fresh = defaultSave()
  if (previous) {
    fresh.settings = { ...previous.settings }
    fresh.bestScore = previous.bestScore || 0
    fresh.legacyBest = previous.legacyBest || 0
    fresh.unlockedSkins = [...new Set(['kohaku', ...(previous.unlockedSkins || [])])]
    fresh.unlockedAccessories = [...new Set(['none', ...(previous.unlockedAccessories || [])])]
    fresh.skin = previous.unlockedSkins?.includes(previous.skin) ? previous.skin : 'kohaku'
    fresh.accessory = previous.unlockedAccessories?.includes(previous.accessory) ? previous.accessory : 'none'
    fresh.size = previous.size || 1
    fresh.glow = previous.glow !== false
  }
  persist(fresh)
  return fresh
}

export function unlockAchievement(save, id, label) {
  if (save.achievements.includes(id)) return null
  save.achievements.push(id)
  persist(save)
  return label || id
}

export function buyCustomization(save, kind, key) {
  const table = kind === 'skin' ? SKINS : ACCESSORIES
  const unlocked = kind === 'skin' ? save.unlockedSkins : save.unlockedAccessories
  const def = table[key]
  if (!def) return { ok: false, error: 'Objeto desconocido.' }
  if (unlocked.includes(key)) {
    if (kind === 'skin') save.skin = key
    else save.accessory = key
    persist(save)
    return { ok: true }
  }
  if (save.coins < def.price) return { ok: false, error: `Necesitas ${def.price} monedas.` }
  save.coins -= def.price
  unlocked.push(key)
  if (kind === 'skin') save.skin = key
  else save.accessory = key
  persist(save)
  return { ok: true, purchased: true }
}
