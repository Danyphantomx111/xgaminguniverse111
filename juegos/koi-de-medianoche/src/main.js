// Koi de Medianoche: El Despertar del Jardín de la Luna — punto de entrada.
// Arquitectura modular: escena, protagonista, controles, entidades, misiones,
// audio, guardado, interfaz y cliente cooperativo opcional.

import * as THREE from 'three'
import { QUALITY, WORLD_RADIUS, ACHIEVEMENTS } from './config.js'
import { loadSave, persist, newGameSave, unlockAchievement } from './save.js'
import { AudioEngine } from './audio.js'
import { World } from './world.js'
import { Koi } from './koi.js'
import { Controls } from './controls.js'
import { Entities } from './entities.js'
import { Missions } from './missions.js'
import { UI } from './ui.js'
import { CoopClient, COOP_STATUS } from './net.js'
import { runTestHarness } from './test-harness.js'
import { SpaceExperience } from './space/game.js'
import { SpaceWorld } from './space/world.js'
import { startSpaceFallback2D } from './space/fallback2d.js'
import { runSpaceHarness } from './space/qa.js'

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch { return false }
}

class Game {
  constructor() {
    this.save = loadSave()
    this.audio = new AudioEngine(this.save.settings)
    this.rendererOk = hasWebGL()
    this.mode = 'title'
    this.shield = 0
    this.invuln = 0
    this.noHitTime = 0
    this.saveTimer = 0
    this.visited = new Set()
    this.result = { ok: true, errors: [] }
    this.frameCount = 0
    this.activeMode = 'pond'
    this.space = null
  }

  start() {
    const root = document.getElementById('ui')
    const params = new URLSearchParams(location.search)
    if (!this.rendererOk) {
      if (params.get('mode') === 'space') {
        startSpaceFallback2D(root, this.audio)
        return
      }
      root.innerHTML = `<div class="screen"><div class="brand"><div class="eyebrow">Koi de Medianoche</div><h1>WebGL no disponible</h1>
        <p style="color:#cfe2f2;max-width:440px">El remaster 3D requiere WebGL. Puedes jugar la <b>Expedición Estelar en modo 2D</b> (Canvas alternativo real)
        o abrir el arcade original (<code>arcade-v1.html</code>).</p></div>
        <div class="menu"><button class="btn" id="fb-space">Expedición Estelar 2D</button>
        <a class="btn ghost" href="./../arcade-v1.html">Arcade original 2D</a></div></div>`
      root.querySelector('#fb-space').onclick = () => startSpaceFallback2D(root, this.audio)
      return
    }
    const canvas = document.getElementById('game')
    this.world = new World(canvas, this.save.settings.quality)
    this.koi = new Koi(this.save)
    this.world.scene.add(this.koi.group)
    this.world.scene.add(this.koi.bubbleRoot)
    this.koi.group.position.set(0, -1.4, -2)

    this.controls = new Controls(canvas, this.save.settings, {
      onPause: () => this.togglePause(),
      onMute: () => this.toggleMute(),
      onInventory: () => this.toggleModal('inventory'),
      onMap: () => this.toggleModal('map'),
    })
    this.ui = new UI(root, this.save, {
      onMenu: (act) => this.onMenu(act),
      onPause: () => this.togglePause(),
      onMute: () => this.toggleMute(),
      onInventory: () => this.toggleModal('inventory'),
      onMap: () => this.toggleModal('map'),
      onChapter: (i) => this.startChapter(i),
      onCustomize: () => this.koi.applyCustomization(this.save),
      onSettings: () => this.applySettings(),
      onQuality: (q) => this.changeQuality(q),
      onModalClosed: () => this.onModalClosed(),
      onMapDraw: () => this.ui.drawMap(this.koi.group.position),
      onSpace: () => this.enterSpace(),
    })
    this.ui.setMuted(this.save.settings.muted)
    this.controls.bindTouch(root)

    this.entities = new Entities(this.world, this.save.settings.quality, {
      onLantern: (l) => this.missions.onLantern(l),
      onPearl: () => { this.shield = 8; this.missions.onPearl() },
      onMemory: (m) => this.missions.onMemory(m),
      onRune: (r) => this.missions.onRune(r),
      onAnchor: (a) => this.missions.onAnchor(a),
      onBabyFollow: (b) => this.missions.onBabyFollow(b),
      onBabySafe: (b) => this.missions.onBabySafe(b),
      onShadowHit: () => this.shadowHit(),
    })
    this.missions = new Missions(this.save, this.entities, {
      dialog: (lines, done) => this.showDialog(lines, done),
      toast: (m) => this.ui.toast(m),
      sfx: (n, a) => this.audio.sfx(n, a),
      hud: () => this.refreshHUD(),
      celebrate: (m) => { this.ui.banner(`CAPÍTULO ${m.chapter} COMPLETADO`, m.title, `+${m.reward.coins} monedas · recompensa desbloqueada`); this.audio.sfx('mission') },
      finale: () => { this.mode = 'menu'; this.ui.openModal('finale') },
    })

    // Multijugador: solo si se proporciona un servidor real mediante ?coop=
    const coopUrl = new URLSearchParams(location.search).get('coop')
    this.coop = new CoopClient({
      scene: this.world.scene,
      makeRemoteKoi: () => {
        const remote = new Koi({ skin: 'sanke', accessory: 'none', size: 0.95, glow: true })
        remote.bodyMat.emissiveIntensity = 0.35
        return remote.group
      },
      onStatus: (text, status) => {
        if (status !== COOP_STATUS.DISABLED) this.ui.toast(`Cooperación: ${text}`)
      },
      onSignal: (msg) => this.ui.toast(`Señal de otro koi: ${msg.kind}`),
    })
    if (coopUrl) {
      const code = new URLSearchParams(location.search).get('room') || 'luna'
      this.coop.connect(coopUrl, code, 'Koi')
    }

    // Tecla de interacción
    window.addEventListener('keydown', (e) => {
      if (e.key.toLowerCase() === 'e' && this.mode === 'playing' && !this.ui.modalOpen) {
        this.interact()
      }
    })

    window.addEventListener('resize', () => this.world.resize())
    window.addEventListener('pointerdown', () => this.audio.unlock(), { once: true })
    window.addEventListener('keydown', () => this.audio.unlock(), { once: true })

    this.ui.showTitle()
    this.last = performance.now()
    const qparams = new URLSearchParams(location.search)
    if (qparams.get('mode') === 'space' || qparams.get('test') === 'space' || ['space', 'space-fx', 'space-map'].includes(qparams.get('shot'))) {
      this.enterSpace()
    }
    const spaceShot = (qparams.get('shot') || '').startsWith('space')
    if (qparams.get('test') === 'space' || spaceShot) runSpaceHarness(this)
    else if (qparams.get('test') === '1' || qparams.has('shot')) runTestHarness(this)
    requestAnimationFrame((t) => this.loop(t))
  }

  onMenu(act) {
    this.audio.unlock()
    this.audio.sfx('ui')
    if (act === 'new') {
      this.save = newGameSave(this.save)
      this.missions.save = this.save
      this.ui.save = this.save
      this.koi.applyCustomization(this.save)
      this.startChapter(0, false)
    } else if (act === 'continue') {
      this.startChapter(this.save.missionIndex, true)
    } else if (act === 'title') {
      this.mode = 'title'
      this.controls.enabled = false
      this.coop.disconnect()
      this.ui.showTitle()
    } else if (act === 'resume') {
      this.mode = 'playing'
      this.controls.enabled = true
    } else if (act === 'space') {
      this.enterSpace()
    } else {
      this.ui.openModal(act)
    }
  }

  enterSpace() {
    if (!this.space) {
      this.space = new SpaceExperience(this.world.renderer, document.getElementById('game'), this.save.settings, this.audio, {
        onBackToPond: () => {
          this.world.renderer.setPixelRatio(Math.max(0.4, this.world.baseDpr * this.world.dynScale))
          this.space.deactivate()
          this.activeMode = 'pond'
          this.mode = 'title'
          this.controls.enabled = false
          this.ui.showTitle()
        },
        onMute: () => {
          this.toggleMute()
          const b = document.querySelector('#s-mute')
          if (b) b.textContent = this.save.settings.muted ? '🔇' : '🔊'
        },
        onQuality: (q) => this.changeSpaceQuality(q),
      })
      this.space.start()
    }
    this.activeMode = 'space'
    this.mode = 'paused'
    this.controls.enabled = false
    this.space.activate()
  }

  changeSpaceQuality(q) {
    if (!this.space?.world || !['low', 'medium', 'high'].includes(q) || q === this.save.settings.quality) return
    this.save.settings.quality = q
    persist(this.save)
    const sp = this.space
    const sector = sp.save.sectorId
    sp.world.dispose()
    sp.world = new SpaceWorld(this.world.renderer, q, this.save.settings.reducedMotion)
    sp.phenomena.world = sp.world
    sp.phenomena.scene = sp.world.scene
    sp.world.loadSector(sector)
    sp.spawnLanterns()
  }

  startChapter(index, skipIntro = false) {
    this.ui.hideTitle()
    this.mode = 'playing'
    this.controls.enabled = true
    this.shield = 0
    this.invuln = 1.5
    this.koi.group.position.set(0, -1.4, -2)
    this.koi.velocity = new THREE.Vector3()
    this.controls.camPos.set(0, 5, 6.5)
    this.missions.beginChapter(index, skipIntro)
    if (skipIntro) {
      this.ui.banner(`CAPÍTULO ${(this.missions.current?.chapter) || 5}`, this.missions.current?.title || 'El Jardín Despierta', 'El Jardín de la Luna te espera')
    }
    this.refreshHUD()
  }

  showDialog(lines, done) {
    this.mode = 'dialog'
    this.controls.enabled = false
    this.ui.dialog(lines, () => {
      if (this.mode === 'dialog') { this.mode = 'playing'; this.controls.enabled = true }
      this.refreshHUD()
      done?.()
    })
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.mode = 'paused'
      this.controls.enabled = false
      this.ui.openModal('pause')
    } else if (this.mode === 'paused') {
      this.ui.closeModal()
    }
  }

  toggleMute() {
    this.save.settings.muted = !this.save.settings.muted
    this.audio.setMuted(this.save.settings.muted)
    this.ui.setMuted(this.save.settings.muted)
    persist(this.save)
  }

  toggleModal(name) {
    if (this.mode !== 'playing') return
    this.mode = 'menu'
    this.controls.enabled = false
    this.ui.openModal(name)
  }

  onModalClosed() {
    if (this.mode === 'menu' || this.mode === 'paused') {
      if (this.save.missionIndex >= 5 && this.missions.current === null) return
      this.mode = 'playing'
      this.controls.enabled = true
    }
  }

  applySettings() {
    this.audio.setVolume(this.save.settings.volume)
    this.audio.setMuted(this.save.settings.muted)
    persist(this.save)
  }

  changeQuality(q) {
    if (!QUALITY[q] || q === this.save.settings.quality) return
    this.save.settings.quality = q
    persist(this.save)
    const cam = this.world.camera.clone()
    this.world.renderer.dispose()
    this.world = new World(document.getElementById('game'), q)
    this.world.scene.add(this.koi.group, this.koi.bubbleRoot)
    this.entities = new Entities(this.world, q, {
      onLantern: (l) => this.missions.onLantern(l),
      onPearl: () => { this.shield = 8; this.missions.onPearl() },
      onMemory: (m) => this.missions.onMemory(m),
      onRune: (r) => this.missions.onRune(r),
      onAnchor: (a) => this.missions.onAnchor(a),
      onBabyFollow: (b) => this.missions.onBabyFollow(b),
      onBabySafe: (b) => this.missions.onBabySafe(b),
      onShadowHit: () => this.shadowHit(),
    })
    this.missions.entities = this.entities
    this.world.camera.position.copy(cam.position)
  }

  interact() {
    this.audio.unlock()
    const ok = this.missions.interact(this.koi.group.position, this.shield > 0)
    if (!ok) this.ui.toast('Acércate a un personaje u objeto interactivo')
    else this.audio.sfx('ui')
    return ok
  }

  shadowHit() {
    if (this.invuln > 0 || this.mode !== 'playing') return
    if (this.shield > 0) {
      this.save.score += 25
      this.audio.sfx('collect', 6)
      this.ui.toast('Escudo: sombra disipada · +25')
      return
    }
    this.save.pets = Math.max(0, this.save.pets - 1)
    this.invuln = 2.2
    this.noHitTime = 0
    this.audio.sfx('hit')
    this.ui.toast('Una sombra rozó tus pétalos')
    if (this.save.pets <= 0) {
      this.save.pets = 3
      this.save.score = Math.max(0, this.save.score - 50)
      this.koi.group.position.set(0, -1.4, -2)
      this.koi.velocity = new THREE.Vector3()
      this.ui.toast('La luz del Estanque te devolvió al centro · -50 pts')
    }
    persist(this.save)
    this.refreshHUD()
  }

  refreshHUD() {
    if (!this.ui || !this.missions) return
    this.ui.updateHUD(this.missions, this.world.zoneAt(this.koi.group.position.x, this.koi.group.position.z), this.shield)
  }

  updatePlayer(dt) {
    const inp = this.controls.input()
    const pos = this.koi.group.position
    const acc = inp.boost ? 30 : 18
    const max = inp.boost ? 10.5 : 6.6
    this.koi.velocity.x += inp.x * acc * dt
    this.koi.velocity.z += inp.z * acc * dt
    this.koi.velocity.y += inp.y * (acc * 0.65) * dt
    this.koi.velocity.multiplyScalar(Math.exp(-dt * (inp.x || inp.z ? 1.9 : 3.4)))
    const planar = Math.hypot(this.koi.velocity.x, this.koi.velocity.z)
    if (planar > max) { this.koi.velocity.x *= max / planar; this.koi.velocity.z *= max / planar }
    this.koi.velocity.y = THREE.MathUtils.clamp(this.koi.velocity.y, -4.5, 4.5)
    pos.addScaledVector(this.koi.velocity, dt)

    // Límites del estanque y colisiones con el lecho / superficie
    const r = Math.hypot(pos.x, pos.z)
    const limit = WORLD_RADIUS - 4
    if (r > limit) {
      pos.x *= limit / r; pos.z *= limit / r
      this.koi.velocity.x *= -0.25; this.koi.velocity.z *= -0.25
    }
    const minY = this.world.floorHeight(pos.x, pos.z) + 0.9
    if (pos.y < minY) { pos.y = minY; this.koi.velocity.y = Math.max(0, this.koi.velocity.y) }
    if (pos.y > -0.25) { pos.y = -0.25; this.koi.velocity.y = Math.min(0, this.koi.velocity.y) }

    this.koi.update(dt, this.koi.velocity, this.world.elapsed)
    const zone = this.world.zoneAt(pos.x, pos.z)
    this.audio.setAmbientMood(zone.id)
    this.visited.add(zone.id)
    if (this.visited.size >= 4) unlockAchievement(this.save, 'explorador', ACHIEVEMENTS.explorador)
    this.ui.setHint(this.missions.hint(pos))
    this.coop.sendPose(pos, this.koi.velocity, this.koi.group.rotation.y, this.missions.missionId)
  }

  updateTitle(dt) {
    // Cámara cinematográfica orbitando el estanque
    const t = this.world.elapsed * 0.12
    this.world.camera.position.set(Math.sin(t) * 18, 7 + Math.sin(t * 0.7) * 2, Math.cos(t) * 18)
    this.world.camera.lookAt(0, -1.2, 0)
    const p = this.koi.group.position
    p.set(Math.sin(t * 1.8) * 4.5, -1.3 + Math.sin(t * 2.2) * 0.25, Math.cos(t * 1.8) * 4.5)
    const vel = new THREE.Vector3(Math.cos(t * 1.8), 0, -Math.sin(t * 1.8)).multiplyScalar(2)
    this.koi.update(dt, vel, this.world.elapsed)
  }

  loop(now) {
    const dt = Math.min(0.1, (now - this.last) / 1000)
    this.last = now
    this.frameCount++
    try {
      if (this.activeMode === 'space') {
        this.space.update(dt)
        this.space.render()
        requestAnimationFrame((t) => this.loop(t))
        return
      }
      this.world.update(dt)
      this.world.adaptResolution(dt)
      if (this.mode === 'playing') {
        if (this.shield > 0) this.shield = Math.max(0, this.shield - dt)
        if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt)
        this.noHitTime += dt
        if (this.noHitTime > 60) unlockAchievement(this.save, 'sin_miedo', ACHIEVEMENTS.sin_miedo)
        this.updatePlayer(dt)
        this.entities.update(dt, {
          playerPos: this.koi.group.position,
          missionId: this.missions.missionId,
          missionActive: this.missions.active,
          hasShieldOrEnergy: () => this.shield > 0 || this.save.pets > 0,
        })
        const cam = this.controls.updateCamera(dt, this.koi.group.position, true)
        this.world.camera.position.copy(cam.position)
        this.world.camera.lookAt(cam.target)
        this.saveTimer += dt
        if (this.saveTimer > 15) { this.saveTimer = 0; this.save.playtime += 15; persist(this.save) }
        if (Math.floor(this.world.elapsed * 2) !== Math.floor((this.world.elapsed - dt) * 2)) this.refreshHUD()
        this.coop.update(dt)
      } else if (this.mode === 'title') {
        this.updateTitle(dt)
      } else {
        const cam = this.controls.updateCamera(dt, this.koi.group.position, false)
        this.world.camera.position.copy(cam.position)
        this.world.camera.lookAt(cam.target)
      }
      this.world.render()
    } catch (err) {
      console.error('[Koi3D]', err)
      this.result.errors.push(String(err?.message || err))
      if (this.result.errors.length > 5) this.result.errors = this.result.errors.slice(-5)
    }
    requestAnimationFrame((t) => this.loop(t))
  }
}

window.__KOI_GAME__ = new Game()
window.__KOI_GAME__.start()
