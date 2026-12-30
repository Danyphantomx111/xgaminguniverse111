// Fenómenos espaciales con ciclo de vida real y efectos sobre la jugabilidad:
// supernovas, erupciones solares, colisiones cósmicas, explosiones y ondas de energía.

import * as THREE from 'three'
import { PHENOMENA } from './config.js'

function rand(a, b) { return a + Math.random() * (b - a) }

export class Phenomena {
  constructor(world, hooks = {}) {
    this.world = world
    this.scene = world.scene
    this.hooks = hooks
    this.active = []
    this.timers = { supernova: 12, flare: 6, collision: 10, wave: 8 }
    this.counts = { supernova: 0, flare: 0, collision: 0, wave: 0 }
  }

  makeWave(color, maxRadius = 90, speed = 18, life = 7) {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.12, 8, 48),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    mesh.rotation.x = Math.PI * 0.5
    return { mesh, radius: 1, maxRadius, speed, life, maxLife: life, hit: false }
  }

  spawnSupernova(origin) {
    const pos = origin || new THREE.Vector3(rand(-35, 35), rand(-14, 14), rand(-100, -40))
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(2.5, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff6d2, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    core.position.copy(pos)
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0xff8a4a, transparent: true, opacity: 0.28, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    shell.position.copy(pos)
    const wave = this.makeWave(0xffd58a, 110, 22, 8)
    wave.mesh.position.copy(pos)
    const light = new THREE.PointLight(0xffd58a, 5, 120, 1.4)
    light.position.copy(pos)
    this.scene.add(core, shell, wave.mesh, light)
    this.active.push({
      type: 'supernova', pos, age: 0, life: 9, core, shell, wave, light, hit: false,
    })
    this.counts.supernova++
    this.hooks.onEvent?.('¡Supernova detectada! Mantén distancia o usa el escudo')
  }

  spawnFlare(origin) {
    const sun = this.world.planets.find((p) => p.def.type === 'sun')
    const pos = origin || (sun ? sun.group.position.clone() : new THREE.Vector3(0, 2, -72))
    const dir = new THREE.Vector3(rand(-1, 1), rand(-0.5, 0.8), rand(0.4, 1)).normalize()
    const length = 26 + Math.random() * 18
    const curve = new THREE.CatmullRomCurve3([
      pos.clone(),
      pos.clone().addScaledVector(dir, length * 0.45).add(new THREE.Vector3(rand(-6, 6), rand(-4, 4), 0)),
      pos.clone().addScaledVector(dir, length),
    ])
    const jet = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.9, 6, false),
      new THREE.MeshBasicMaterial({ color: 0xffb45c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    const light = new THREE.PointLight(0xff9a40, 3.5, 55, 1.5)
    light.position.copy(pos).addScaledVector(dir, length * 0.5)
    // Fragmento de energía solar que el jugador puede recoger
    const frag = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.9, 0),
      new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb45c, emissiveIntensity: 1.1 })
    )
    frag.position.copy(pos).addScaledVector(dir, length)
    this.scene.add(jet, light, frag)
    this.active.push({ type: 'flare', pos, dir, jet, light, frag, age: 0, life: 11, collected: false, length })
    this.counts.flare++
    this.hooks.onEvent?.('Erupción solar: recoge el fragmento de energía')
  }

  spawnCollision() {
    const pos = new THREE.Vector3(rand(-45, 45), rand(-12, 14), rand(-90, -15))
    const a = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), new THREE.MeshStandardMaterial({ color: 0x8b94a3, roughness: 0.95 }))
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 0), new THREE.MeshStandardMaterial({ color: 0x6f7889, roughness: 0.95 }))
    a.position.copy(pos).add(new THREE.Vector3(-12, 2, 0))
    b.position.copy(pos).add(new THREE.Vector3(12, -2, 0))
    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    flash.position.copy(pos)
    const wave = this.makeWave(0xff9a5c, 42, 16, 4)
    wave.mesh.position.copy(pos)
    wave.mesh.visible = false
    this.scene.add(a, b, flash, wave.mesh)
    this.active.push({ type: 'collision', pos, a, b, flash, wave, age: 0, life: 6, exploded: false })
    this.counts.collision++
  }

  spawnEnergyWave(origin) {
    const pos = origin || new THREE.Vector3(rand(-30, 30), rand(-8, 8), rand(-80, -20))
    const wave = this.makeWave(0x7cf7ff, 75, 20, 5)
    wave.mesh.position.copy(pos)
    this.scene.add(wave.mesh)
    this.active.push({ type: 'wave', pos, wave, age: 0, life: 5, hit: false })
    this.counts.wave++
  }

  disposeEffect(e) {
    for (const key of ['core', 'shell', 'light', 'jet', 'frag', 'a', 'b', 'flash']) {
      const o = e[key]
      if (!o) continue
      this.scene.remove(o)
      o.geometry?.dispose?.()
      o.material?.dispose?.()
    }
    if (e.wave) {
      this.scene.remove(e.wave.mesh)
      e.wave.mesh.geometry.dispose(); e.wave.mesh.material.dispose()
    }
  }

  update(dt, game) {
    const ship = game.shipPos
    const rate = this.world.q.phenomenaRate
    for (const k of Object.keys(this.timers)) {
      this.timers[k] -= dt
      if (this.timers[k] > 0) continue
      if (k === 'supernova') this.spawnSupernova()
      else if (k === 'flare') this.spawnFlare()
      else if (k === 'collision') this.spawnCollision()
      else if (k === 'wave') this.spawnEnergyWave()
      const ranges = PHENOMENA[k + 'Interval'] || [12, 20]
      this.timers[k] = rand(ranges[0], ranges[1]) / rate
    }

    for (let i = this.active.length - 1; i >= 0; i--) {
      const e = this.active[i]
      e.age += dt
      const k = e.age / e.life
      if (k >= 1) { this.disposeEffect(e); this.active.splice(i, 1); continue }

      if (e.type === 'supernova') {
        e.core.scale.setScalar(1 + k * 14)
        e.core.material.opacity = Math.max(0, 1 - k * 1.6)
        e.shell.scale.setScalar(3 + k * 65)
        e.shell.material.opacity = Math.max(0, 0.28 * (1 - k))
        e.light.intensity = Math.max(0, 5 * (1 - k))
        e.wave.radius += e.wave.speed * dt
        e.wave.mesh.scale.setScalar(e.wave.radius)
        e.wave.mesh.material.opacity = Math.max(0, 0.85 * (1 - k))
        const d = ship.distanceTo(e.pos)
        if (!e.wave.hit && Math.abs(d - e.wave.radius) < 4) {
          e.wave.hit = true
          this.hooks.onWaveHit?.('supernova')
          game.onSupernovaWave?.()
        }
      } else if (e.type === 'flare') {
        e.jet.material.opacity = Math.max(0, 0.85 * (1 - k))
        e.light.intensity = Math.max(0, 3.5 * (1 - k))
        e.frag.rotation.y += dt * 2.2
        e.frag.position.y += Math.sin(e.age * 2) * dt * 0.5
        if (!e.collected && ship.distanceTo(e.frag.position) < 3.4) {
          e.collected = true
          e.frag.visible = false
          this.hooks.onFlareCollect?.()
        }
      } else if (e.type === 'collision') {
        if (e.age < 2.1) {
          e.a.position.x += 6 * dt
          e.b.position.x -= 6 * dt
          e.a.rotation.x += dt; e.b.rotation.y += dt
        } else if (!e.exploded) {
          e.exploded = true
          e.a.visible = false; e.b.visible = false
          e.flash.material.opacity = 1
          e.wave.mesh.visible = true
          this.hooks.onEvent?.('Colisión cósmica: onda de energía')
          const d = ship.distanceTo(e.pos)
          if (d < 16) this.hooks.onWaveHit?.('collision')
        }
        if (e.exploded) {
          e.flash.scale.setScalar(1 + (e.age - 2.1) * 12)
          e.flash.material.opacity = Math.max(0, 1 - (e.age - 2.1) * 1.2)
          e.wave.radius += e.wave.speed * dt
          e.wave.mesh.scale.setScalar(e.wave.radius)
          e.wave.mesh.material.opacity = Math.max(0, 0.7 * (1 - k))
        }
      } else if (e.type === 'wave') {
        e.wave.radius += e.wave.speed * dt
        e.wave.mesh.scale.setScalar(e.wave.radius)
        e.wave.mesh.material.opacity = Math.max(0, 0.75 * (1 - k))
        const d = ship.distanceTo(e.pos)
        if (!e.wave.hit && Math.abs(d - e.wave.radius) < 3.5) {
          e.wave.hit = true
          this.hooks.onWaveHit?.('wave')
        }
      }
    }
  }

  clear() {
    for (const e of this.active) this.disposeEffect(e)
    this.active = []
  }
}
