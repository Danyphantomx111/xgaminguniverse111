// Campaña de cinco misiones: estado, objetivos verificables, recompensas,
// diálogos, acertijos e interacciones con el mundo.

import { MISSIONS, ITEMS, ACHIEVEMENTS, ZONES } from './config.js'
import { persist, unlockAchievement } from './save.js'

export class Missions {
  constructor(save, entities, hooks) {
    this.save = save
    this.entities = entities
    this.hooks = hooks // { dialog, toast, sfx, hud, celebrate, finale }
    this.state = {
      lanterns: 0,
      talkSora: false,
      caveOpened: false,
      runeOrder: [],
      fragmentTaken: false,
      rescued: 0,
      anchors: 0,
      altarDone: false,
    }
    this.active = false
    this.pendingOutro = false
  }

  get missionId() {
    const m = MISSIONS[this.save.missionIndex]
    return m ? m.id : null
  }

  get current() {
    return MISSIONS[this.save.missionIndex] || null
  }

  beginChapter(index = this.save.missionIndex, skipIntro = false) {
    const m = MISSIONS[index]
    if (!m) { this.active = false; this.hooks.finale?.(); return }
    this.save.missionIndex = index
    this.state = { lanterns: 0, talkSora: false, caveOpened: false, runeOrder: [], fragmentTaken: false, rescued: 0, anchors: 0, altarDone: false }
    this.active = true
    this.pendingOutro = false
    // Reponer faroles y entidades de la misión
    for (const l of this.entities.lanterns) {
      const zoneOk = (index === 0 && l.zone === 'luna') || (index === 1 && l.zone === 'bosque')
      l.active = zoneOk
      l.mesh.visible = zoneOk
    }
    persist(this.save)
    this.hooks.hud?.()
    if (!skipIntro && m.intro?.length) {
      this.hooks.dialog?.(m.intro, () => this.hooks.hud?.())
    }
  }

  objectives() {
    const m = this.current
    if (!m) return []
    switch (m.id) {
      case 'm1':
        return [
          { text: `Recoge faroles de loto en el Estanque de la Luna (${Math.min(this.state.lanterns, 5)}/5)`, done: this.state.lanterns >= 5 },
          { text: 'Habla con Sora, el Koi Anciano', done: this.state.talkSora },
        ]
      case 'm2':
        return [
          { text: `Recoge faroles en el Bosque Sumergido (${Math.min(this.state.lanterns, 4)}/4)`, done: this.state.lanterns >= 4 },
          { text: 'Abre la entrada secreta del bosque', done: this.state.caveOpened },
        ]
      case 'm3':
        return [
          { text: `Activa las runas: Luna → Agua → Llama (${this.state.runeOrder.length}/3)`, done: this.state.runeOrder.length >= 3 },
          { text: 'Recupera el fragmento de energía del altar', done: this.state.fragmentTaken },
        ]
      case 'm4':
        return [
          { text: `Guía a los alevines al Vivero (${this.state.rescued}/3)`, done: this.state.rescued >= 3 },
        ]
      case 'm5':
        return [
          { text: `Purifica las anclas de sombra (${this.state.anchors}/3)`, done: this.state.anchors >= 3 },
          { text: 'Restaura el Altar de la Luna', done: this.state.altarDone },
        ]
      default:
        return []
    }
  }

  checkComplete() {
    if (!this.active || this.pendingOutro) return
    const done = this.objectives().every((o) => o.done)
    if (!done) return
    const m = this.current
    this.active = false
    this.pendingOutro = true
    this.save.coins += m.reward.coins || 0
    if (m.reward.item && !this.save.inventory.includes(m.reward.item)) this.save.inventory.push(m.reward.item)
    if (m.reward.unlock) {
      if (!this.save.unlockedAccessories.includes(m.reward.unlock)) this.save.unlockedAccessories.push(m.reward.unlock)
      if (!this.save.unlockedSkins.includes(m.reward.unlock)) this.save.unlockedSkins.push(m.reward.unlock)
    }
    if (!this.save.completedMissions.includes(m.id)) this.save.completedMissions.push(m.id)
    this.save.missionIndex = Math.min(MISSIONS.length, this.save.missionIndex + 1)
    persist(this.save)
    this.hooks.celebrate?.(m)
    const ach = m.id === 'm4' ? unlockAchievement(this.save, 'salvador', ACHIEVEMENTS.salvador)
      : m.id === 'm5' ? unlockAchievement(this.save, 'despertar', ACHIEVEMENTS.despertar) : null
    if (ach) this.hooks.toast?.(`Logro: ${ach}`)
    const outroLines = m.outro ? [[m.outro[0][0], m.outro[0][1]]] : []
    this.hooks.dialog?.(outroLines, () => {
      this.pendingOutro = false
      if (m.id === 'm5') this.hooks.finale?.()
      else this.beginChapter(this.save.missionIndex)
    })
  }

  onLantern(l) {
    this.save.lanterns += 1
    this.save.score += 10
    this.hooks.sfx?.('collect', Math.min(8, this.save.lanterns % 9))
    this.hooks.toast?.('Farol de loto recogido · +10')
    if (this.missionId === 'm1' && l.zone === 'luna') {
      this.state.lanterns = Math.min(5, this.state.lanterns + 1)
      if (this.state.lanterns === 5) this.hooks.toast?.('Vuelve con Sora para continuar')
    } else if (this.missionId === 'm2' && l.zone === 'bosque') {
      this.state.lanterns = Math.min(4, this.state.lanterns + 1)
    }
    if (this.save.lanterns === 1) unlockAchievement(this.save, 'primer_farol', ACHIEVEMENTS.primer_farol)
    persist(this.save)
    this.hooks.hud?.()
    this.checkComplete()
  }

  onPearl() {
    this.save.pets = Math.min(5, this.save.pets + 1)
    this.save.score += 25
    this.hooks.sfx?.('pearl')
    this.hooks.toast?.('Perla de luna: energía restaurada + escudo')
    persist(this.save)
    this.hooks.hud?.()
  }

  onMemory(m) {
    if (this.save.memories.includes(m.id)) return
    this.save.memories.push(m.id)
    if (ITEMS[m.id]) this.save.inventory.push(m.id)
    this.save.coins += 12
    this.hooks.sfx?.('discover')
    this.hooks.toast?.(`Descubrimiento: ${ITEMS[m.id]?.name || 'Recuerdo'} · +12 monedas`)
    if (this.save.memories.length >= 6) unlockAchievement(this.save, 'coleccionista', ACHIEVEMENTS.coleccionista)
    persist(this.save)
    this.hooks.hud?.()
  }

  onRune(rune) {
    const order = ['luna', 'agua', 'llama']
    const expected = order[this.state.runeOrder.length]
    if (rune.id !== expected) {
      this.state.runeOrder = []
      for (const r of this.entities.runes) r.active = false
      this.hooks.toast?.('Las runas se apagaron · Orden: Luna → Agua → Llama')
      this.hooks.sfx?.('hit')
      return
    }
    rune.active = true
    this.state.runeOrder.push(rune.id)
    this.hooks.sfx?.('collect', this.state.runeOrder.length + 3)
    this.hooks.toast?.(`Runa activada: ${rune.id}`)
    this.hooks.hud?.()
    this.checkComplete()
  }

  onAnchor(a) {
    if (a.purified) return
    a.purified = true
    a.mesh.visible = false
    this.state.anchors += 1
    this.save.score += 60
    this.hooks.sfx?.('discover')
    this.hooks.toast?.(`Ancla de sombra purificada (${this.state.anchors}/3)`)
    this.hooks.hud?.()
    this.checkComplete()
  }

  onBabyFollow() {
    this.hooks.sfx?.('ui')
    this.hooks.toast?.('Un alevín te sigue · llévalo al Vivero')
  }

  onBabySafe() {
    this.state.rescued += 1
    this.save.score += 40
    this.hooks.sfx?.('pearl')
    this.hooks.toast?.(`Alevín a salvo (${this.state.rescued}/3)`)
    this.hooks.hud?.()
    this.checkComplete()
  }

  /** Interacción manual (E / botón táctil) con NPCs, cueva y altares. */
  interact(playerPos, shieldActive) {
    if (!this.active) return false
    const mid = this.missionId
    // NPC de la misión 1
    const sora = this.entities.npcs.find((n) => n.key === 'guia')
    if (mid === 'm1' && this.state.lanterns >= 5 && sora && playerPos.distanceTo(sora.pos) < 4.2) {
      this.state.talkSora = true
      this.hooks.sfx?.('mission')
      this.checkComplete()
      return true
    }
    // Entrada secreta del bosque
    if (mid === 'm2' && this.state.lanterns >= 4 && Math.hypot(playerPos.x + 43, playerPos.z + 29) < 5) {
      this.state.caveOpened = true
      this.hooks.sfx?.('discover')
      this.hooks.toast?.('Entrada secreta abierta · camino al Templo')
      this.checkComplete()
      return true
    }
    // Fragmento en el altar del templo
    if (mid === 'm3' && this.state.runeOrder.length >= 3 && Math.hypot(playerPos.x - 33, playerPos.z + 25) < 4.2) {
      this.state.fragmentTaken = true
      this.hooks.sfx?.('mission')
      this.checkComplete()
      return true
    }
    // Restauración final
    if (mid === 'm5' && this.state.anchors >= 3 && Math.hypot(playerPos.x - 28, playerPos.z - 30) < 5.5) {
      this.state.altarDone = true
      this.hooks.sfx?.('victory')
      if (this.entities.world.heartOrb) this.entities.world.heartOrb.material.emissive.setHex(0xffd58a)
      this.checkComplete()
      return true
    }
    // Diálogo ambiental con cualquier NPC cercano
    const npc = this.entities.npcs.find((n) => playerPos.distanceTo(n.pos) < 4)
    if (npc) {
      const lines = {
        guia: [['Sora, el Koi Anciano', 'Cada farol que enciendes despierta un recuerdo del jardín.']],
        guardiana: [['Née, Guardiana del Vivero', 'Los alevines confían en quien nada con calma.']],
        sabio: [['Ishi, Espíritu de Piedra', 'La Luna, el Agua y la Llama: ese es el orden de la inscripción.']],
        eco: [['Eco de la Luna', 'La Sombra no quiere destruir el jardín... solo teme que la luz se apague.']],
      }
      this.hooks.dialog?.(lines[npc.key])
      return true
    }
    return false
  }

  hasShieldOrEnergy() {
    return true // la energía del jardín permite purificar anclas; el escudo acelera el proceso
  }

  /** Pista contextual mostrada cerca de un objetivo interactivo. */
  hint(playerPos) {
    if (!this.active) return ''
    const mid = this.missionId
    if (mid === 'm1' && this.state.lanterns >= 5) {
      const sora = this.entities.npcs.find((n) => n.key === 'guia')
      if (sora && playerPos.distanceTo(sora.pos) < 6) return 'Pulsa E para hablar con Sora'
    }
    if (mid === 'm2' && this.state.lanterns >= 4 && Math.hypot(playerPos.x + 43, playerPos.z + 29) < 7) return 'Pulsa E para abrir la entrada secreta'
    if (mid === 'm3' && this.state.runeOrder.length >= 3 && Math.hypot(playerPos.x - 33, playerPos.z + 25) < 7) return 'Pulsa E para tomar el fragmento'
    if (mid === 'm5' && this.state.anchors >= 3 && Math.hypot(playerPos.x - 28, playerPos.z - 30) < 8) return 'Pulsa E para restaurar el Altar de la Luna'
    for (const n of this.entities.npcs) if (playerPos.distanceTo(n.pos) < 5) return `Pulsa E para hablar con ${n.name}`
    return ''
  }
}
