// «Koi de Medianoche: Expedición Estelar» — bucle jugable del modo espacial.
// Comparte el WebGLRenderer con el estanque; dos escenas separadas sin contextos extra.

import * as THREE from 'three'
import { SECTORS, SPACE_OBJECTIVES, SPACE_SAVE_KEY, SPACE_QUALITY } from './config.js'
import { SpaceWorld } from './world.js'
import { Phenomena } from './phenomena.js'
import { SpaceUI } from './ui.js'
import { Controls } from '../controls.js'

function defaultSpaceSave() {
  return {
    version: 1, score: 0, energy: 3, sectorId: 'orbita',
    visited: ['orbita'], lanterns: 0, flares: 0, wormholes: 0, supernova: 0, altar: 0,
    completed: false, bestScore: 0,
  }
}

function loadSpaceSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SPACE_SAVE_KEY) || 'null')
    if (s && s.version === 1) return { ...defaultSpaceSave(), ...s }
  } catch { /* sin almacenamiento */ }
  return defaultSpaceSave()
}

export class SpaceExperience {
  constructor(renderer, canvas, settings, audio, hooks = {}) {
    this.renderer = renderer
    this.canvas = canvas
    this.settings = settings
    this.audio = audio
    this.hooks = hooks
    this.save = loadSpaceSave()
    this.mode = 'title'
    this.velocity = new THREE.Vector3()
    this.shield = 0
    this.invuln = 0
    this.wormholeCooldown = 0
    this.lanterns = []
    this.elapsed = 0
    this.frameCount = 0
    this.errors = []
    this.root = document.createElement('div')
    this.root.id = 'space-ui'
    document.body.appendChild(this.root)
  }

  start() {
    this.world = new SpaceWorld(this.renderer, this.settings.quality, this.settings.reducedMotion)
    this.controls = new Controls(this.canvas, this.settings, {
      onPause: () => this.togglePause(),
      onMute: () => this.hooks.onMute?.(),
    })
    this.phenomena = new Phenomena(this.world, {
      onEvent: (msg) => this.ui.toast(msg),
      onFlareCollect: () => this.onFlareCollect(),
      onWaveHit: (kind) => this.onWaveHit(kind),
    })
    this.ui = new SpaceUI(this.root, {
      onMenu: (act) => this.onMenu(act),
      onPause: () => this.togglePause(),
      onMute: () => this.hooks.onMute?.(),
      onInteract: () => this.interact(),
      onQuality: (q) => this.hooks.onQuality?.(q),
      onReducedMotion: () => { this.settings.reducedMotion = !this.settings.reducedMotion; this.world.reducedMotion = this.settings.reducedMotion },
      onMap: () => this.openModal('map'),
      onMapDraw: () => this.ui.drawMap(this.state()),
      onModalClosed: () => this.onModalClosed(),
    })
    this.controls.bindTouch(this.root)
    window.addEventListener('keydown', (e) => {
      if (this.mode !== 'playing' || this.ui.modalOpen) return
      if (e.key.toLowerCase() === 'e') this.interact()
    })
    window.addEventListener('resize', () => this.world.resize())
    this.spawnLanterns()
    this.ui.showTitle()
  }

  state() {
    return {
      sectorId: this.save.sectorId,
      objectives: {
        lanterns: this.save.lanterns,
        wormholes: this.save.wormholes,
        flares: this.save.flares,
        supernova: this.save.supernova,
        altar: this.save.altar,
      },
      score: this.save.score,
      energy: this.save.energy,
      shield: this.shield,
      visited: this.save.visited,
      wormholeDist: this.world.ship.position.distanceTo(this.world.wormhole?.group.position || new THREE.Vector3()),
      quality: this.settings.quality,
      reducedMotion: this.settings.reducedMotion,
    }
  }

  persist() {
    try { localStorage.setItem(SPACE_SAVE_KEY, JSON.stringify(this.save)) } catch { /* noop */ }
  }

  spawnLanterns() {
    for (const l of this.lanterns) {
      this.world.scene.remove(l.mesh)
      l.mesh.geometry.dispose(); l.mesh.material.dispose()
    }
    this.lanterns = []
    const sector = SECTORS.find((s) => s.id === this.save.sectorId) || SECTORS[0]
    const r = (i) => ((i * 9301 + 49297) % 233280) / 233280
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.85, 0),
        new THREE.MeshStandardMaterial({ color: 0xffd58a, emissive: 0xffb45c, emissiveIntensity: 1.1, metalness: 0.3, roughness: 0.2 })
      )
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffb45c, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }))
      halo.scale.set(3.6, 3.6, 1)
      const group = new THREE.Group()
      group.add(mesh, halo)
      const a = (i / 8) * Math.PI * 2 + r(i)
      const rad = 18 + r(i + 7) * 34
      group.position.set(Math.cos(a) * rad, (r(i + 3) - 0.5) * 16, Math.sin(a) * rad - 18)
      this.world.scene.add(group)
      this.lanterns.push({ group, mesh, active: true, timer: 0, phase: i * 0.8 })
    }
  }

  activate() {
    this.root.classList.remove('hidden')
    document.getElementById('ui')?.classList.add('hidden')
    this.mode = this.save.completed ? 'title' : 'title'
    if (this.mode === 'title') this.ui.showTitle()
  }

  deactivate() {
    this.root.classList.add('hidden')
    document.getElementById('ui')?.classList.remove('hidden')
    this.mode = 'paused'
    this.controls.enabled = false
  }

  onMenu(act) {
    this.audio.unlock(); this.audio.sfx('ui')
    if (act === 'start') this.startExpedition()
    else if (act === 'back') this.hooks.onBackToPond?.()
    else if (act === 'resume') { this.mode = 'playing'; this.controls.enabled = true }
    else this.ui.openModal(act, this.state())
  }

  startExpedition() {
    this.ui.hideTitle()
    this.mode = 'playing'
    this.controls.enabled = true
    this.velocity.set(0, 0, 0)
    this.world.ship.position.set(0, 0, 12)
    this.world.ship.rotation.set(0, 0, 0)
    this.controls.camPos.set(0, 4, 22)
    this.controls.yaw = 0
    this.controls.pitch = 0.32
    this.persist()
    this.ui.banner('EXPEDICIÓN ESTELAR', SECTORS.find((s) => s.id === this.save.sectorId)?.name, 'El Arca del Koi despierta entre las estrellas')
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.mode = 'paused'
      this.controls.enabled = false
      this.ui.openModal('pause', this.state())
    } else if (this.mode === 'paused') this.ui.closeModal()
  }

  openModal(name) {
    if (this.mode !== 'playing') return
    this.mode = 'menu'
    this.controls.enabled = false
    this.ui.openModal(name, this.state())
  }

  onModalClosed() {
    if (this.mode === 'menu' || this.mode === 'paused') {
      this.mode = 'playing'
      this.controls.enabled = true
    }
  }

  /** Acción de E / botón: restaurar el Farol Galactic al completar los objetivos previos. */
  interact() {
    if (this.save.sectorId !== 'corazon') { this.ui.toast('El altar está en el Corazón de la Galaxia'); return false }
    const altar = new THREE.Vector3(0, -3, -18)
    if (this.world.ship.position.distanceTo(altar) > 11) { this.ui.toast('Acércate al Farol Eterno'); return false }
    const ready = SPACE_OBJECTIVES.slice(0, 4).every((o) => (this.state().objectives[o.id] || 0) >= o.target)
    if (!ready) { this.ui.toast('Faltan objetivos estelares antes de restaurar el Farol'); return false }
    this.save.altar = 1
    this.save.completed = true
    this.save.bestScore = Math.max(this.save.bestScore, this.save.score)
    this.persist()
    this.audio.sfx('victory')
    this.mode = 'menu'
    this.controls.enabled = false
    this.ui.openModal('finale', this.state())
    return true
  }

  onFlareCollect() {
    this.save.flares += 1
    this.save.score += 30
    this.shield = 7
    this.audio.sfx('pearl')
    this.ui.toast('Fragmento solar absorbido · +30 · escudo activo')
    this.persist()
    this.checkObjectives()
  }

  onSupernovaWave() {
    if (this.save.supernova < 1) {
      this.save.supernova = 1
      this.ui.toast('Sobreviviste a la onda de supernova')
    }
    if (this.shield <= 0) this.damage(1, 'La onda de supernova dañó el Arca')
    this.persist()
    this.checkObjectives()
  }

  onWaveHit(kind) {
    if (this.shield > 0) { this.audio.sfx('collect', 6); return }
    if (kind === 'supernova') return // ya gestionado al cruzar la onda
    this.damage(1, kind === 'collision' ? 'Colisión cósmica: -1 energía' : 'Onda de energía: -1 energía')
  }

  damage(n, msg) {
    if (this.invuln > 0) return
    this.save.energy = Math.max(0, this.save.energy - n)
    this.invuln = 2.2
    this.audio.sfx('hit')
    this.ui.toast(msg)
    if (this.save.energy <= 0) {
      this.save.energy = 3
      this.save.score = Math.max(0, this.save.score - 50)
      this.world.ship.position.set(0, 0, 12)
      this.velocity.set(0, 0, 0)
      this.ui.toast('El Arca se reagrupó en órbita segura · -50 pts')
    }
    this.persist()
  }

  travel(destination) {
    if (this.wormholeCooldown > 0) return
    this.wormholeCooldown = 5
    this.phenomena.clear()
    this.save.sectorId = destination
    if (!this.save.visited.includes(destination)) this.save.visited.push(destination)
    this.save.wormholes += 1
    this.save.score += 60
    this.world.loadSector(destination)
    this.spawnLanterns()
    this.world.ship.position.set(0, 0, 18)
    this.velocity.set(0, 0, 0)
    this.audio.sfx('discover')
    const sector = SECTORS.find((s) => s.id === destination)
    this.ui.banner('SALTO HIPERESPACIAL', sector.name, '+60 pts · sector desbloqueado')
    this.persist()
    this.checkObjectives()
  }

  checkObjectives() {
    const st = this.state().objectives
    const done = SPACE_OBJECTIVES.slice(0, 4).every((o) => st[o.id] >= o.target)
    if (done && this.save.sectorId === 'corazon' && !this.save.altar) {
      this.ui.setHint('Pulsa E junto al Farol Eterno para restaurar la galaxia')
    }
  }

  update(dt) {
    this.elapsed += dt
    this.frameCount++
    this.world.adaptResolution(dt)
    if (this.mode === 'title') {
      const t = this.elapsed * 0.08
      this.world.camera.position.set(Math.sin(t) * 24, 6 + Math.sin(t * 0.7) * 3, 22 + Math.cos(t) * 18)
      this.world.camera.lookAt(0, 0, -20)
      this.world.ship.position.set(Math.sin(t * 1.5) * 5, Math.sin(t) * 1.5, 10 + Math.cos(t * 1.5) * 4)
      this.world.update(dt, new THREE.Vector3(Math.cos(t * 1.5), 0, -Math.sin(t * 1.5)), false)
      return
    }
    if (this.mode !== 'playing') return

    if (this.shield > 0) this.shield = Math.max(0, this.shield - dt)
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt)
    if (this.wormholeCooldown > 0) this.wormholeCooldown = Math.max(0, this.wormholeCooldown - dt)

    const inp = this.controls.input()
    const acc = inp.boost ? 42 : 24
    const max = inp.boost ? 28 : 15
    this.velocity.x += inp.x * acc * dt
    this.velocity.z += inp.z * acc * dt
    this.velocity.y += inp.y * acc * 0.7 * dt
    this.velocity.multiplyScalar(Math.exp(-dt * (inp.x || inp.z ? 1.1 : 2.0)))
    const planar = Math.hypot(this.velocity.x, this.velocity.z)
    if (planar > max) { this.velocity.x *= max / planar; this.velocity.z *= max / planar }
    this.velocity.y = THREE.MathUtils.clamp(this.velocity.y, -12, 12)
    const pos = this.world.ship.position
    pos.addScaledVector(this.velocity, dt)
    const dist = Math.hypot(pos.x, pos.z)
    if (dist > 125) { pos.x *= 125 / dist; pos.z *= 125 / dist; this.velocity.multiplyScalar(-0.2) }
    pos.y = THREE.MathUtils.clamp(pos.y, -32, 42)

    const hit = this.world.checkCollision(pos, 1.5)
    if (hit) {
      this.velocity.addScaledVector(pos.clone().sub(hit.kind === 'planet' ? this.world.planets.find((p) => p.def.name === hit.name).group.position : pos.clone().add(new THREE.Vector3(1, 0, 0))).normalize(), 8)
      this.damage(1, hit.kind === 'planet' ? `Impacto en ${hit.name}: -1 energía` : 'Choque con asteroide: -1 energía')
    }

    // Recolección de faroles estelares
    const t = this.elapsed
    for (const l of this.lanterns) {
      if (!l.active) { l.timer -= dt; if (l.timer <= 0) { l.active = true; l.group.visible = true }; continue }
      l.mesh.rotation.y += dt * 1.6
      l.group.position.y += Math.sin(t * 1.5 + l.phase) * dt * 0.25
      if (pos.distanceTo(l.group.position) < 3.5) {
        l.active = false; l.group.visible = false; l.timer = 20
        this.save.lanterns += 1
        this.save.score += 20
        this.audio.sfx('collect', Math.min(8, this.save.lanterns % 9))
        this.ui.toast('Farol estelar recogido · +20')
        this.persist()
      }
    }

    // Agujero de gusano
    const wh = this.world.wormhole
    if (wh && this.wormholeCooldown <= 0 && pos.distanceTo(wh.group.position) < 6.2) {
      this.travel(wh.def.to)
      return
    }

    this.phenomena.update(dt, { shipPos: pos, onSupernovaWave: () => this.onSupernovaWave() })
    this.world.update(dt, this.velocity, inp.boost)

    const cam = this.controls.updateCamera(dt, pos, !this.settings.reducedMotion)
    this.world.camera.position.copy(cam.position)
    this.world.camera.lookAt(cam.target)

    const st = this.state()
    this.ui.updateHUD(st)
    if (this.save.sectorId === 'corazon' && pos.distanceTo(new THREE.Vector3(0, -3, -18)) < 11) {
      this.ui.setHint(SPACE_OBJECTIVES.slice(0, 4).every((o) => st.objectives[o.id] >= o.target) ? 'Pulsa E para restaurar el Farol Galactic' : 'Completa los objetivos para restaurar el Farol')
    } else if (wh && pos.distanceTo(wh.group.position) < 14) {
      this.ui.setHint(`Anillo de salto → ${SECTORS.find((s) => s.id === wh.def.to)?.name}`)
    } else this.ui.setHint('')
  }

  render() {
    this.renderer.render(this.world.scene, this.world.camera)
  }

  /** Métodos de prueba usados por el arnés ?test=space. */
  debugTrigger(type) {
    if (type === 'supernova') this.phenomena.spawnSupernova(this.world.ship.position.clone().add(new THREE.Vector3(0, 0, -25)))
    else if (type === 'flare') this.phenomena.spawnFlare()
    else if (type === 'collision') this.phenomena.spawnCollision()
    else if (type === 'wave') this.phenomena.spawnEnergyWave()
  }
}
