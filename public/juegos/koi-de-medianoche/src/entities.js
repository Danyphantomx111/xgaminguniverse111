// Entidades y comportamientos: faroles, perlas, sombras con IA, bancos de peces,
// alevines, personajes, mecanismos del templo, anclas de sombra y recuerdos.

import * as THREE from 'three'
import { QUALITY, ZONES, CHARACTERS } from './config.js'

function glowDisc(color, size, opacity = 0.6) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 64
  const g = cv.getContext('2d')
  const gr = g.createRadialGradient(32, 32, 1, 32, 32, 30)
  gr.addColorStop(0, color)
  gr.addColorStop(0.4, color + '99')
  gr.addColorStop(1, color + '00')
  g.fillStyle = gr
  g.fillRect(0, 0, 64, 64)
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }))
  sp.scale.set(size, size, 1)
  return sp
}

function rand(seed) {
  let s = seed | 0
  return () => { s = (s * 1664525 + 1013904223) | 0; return ((s >>> 0) / 4294967296) }
}

export class Entities {
  constructor(world, qualityName, callbacks) {
    this.world = world
    this.scene = world.scene
    this.q = QUALITY[qualityName] || QUALITY.medium
    this.cb = callbacks
    this.r = rand(31415)
    this.time = 0
    this.lanterns = []
    this.pearls = []
    this.shadows = []
    this.school = []
    this.babies = []
    this.npcs = []
    this.runes = []
    this.anchors = []
    this.memories = []
    this.spawnAll()
  }

  spawnAll() {
    // Faroles por zona (los de misión se reponen al avanzar)
    const zoneLanterns = { luna: 9, bosque: 7, templo: 4, vivero: 4, corazon: 5 }
    for (const z of ZONES) {
      const n = zoneLanterns[z.id] || 4
      for (let i = 0; i < n; i++) this.spawnLantern(z, false)
    }
    // Perlas de luna (energía / escudo)
    for (let i = 0; i < 8; i++) {
      const z = ZONES[i % ZONES.length]
      this.spawnPearl(z)
    }
    // Criaturas de sombra (patrullan y persiguen)
    for (let i = 0; i < this.q.shadowsAI; i++) {
      const z = ZONES[1 + (i % 4)]
      this.spawnShadow(z, i)
    }
    // Bancos de peces secundarios
    const r = this.r
    for (let i = 0; i < this.q.fish; i++) {
      const z = ZONES[i % ZONES.length]
      const ang = r() * Math.PI * 2, rad = r() * z.radius * 0.75
      const pos = new THREE.Vector3(z.x + Math.cos(ang) * rad, -0.9 - r() * 2.2, z.z + Math.sin(ang) * rad)
      const color = [0xffd58a, 0xff9f68, 0x9fe9ff, 0xd6b3ff][i % 4]
      const mesh = new THREE.Group()
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: color, emissiveIntensity: 0.22 }))
      body.scale.set(0.65, 0.6, 1.8)
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 5), new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.8 }))
      tail.rotation.x = Math.PI * 0.5
      tail.position.z = 0.58
      mesh.add(body, tail)
      mesh.position.copy(pos)
      this.scene.add(mesh)
      this.school.push({ mesh, pos, vel: new THREE.Vector3(), zone: z, phase: r() * 6, baseColor: color })
    }
    // Alevines perdidos (m4)
    const babySpots = [[-14, -6], [-26, 4], [-19, 16]]
    for (let i = 0; i < babySpots.length; i++) {
      const [x, z] = babySpots[i]
      const mesh = new THREE.Group()
      const mat = new THREE.MeshStandardMaterial({ color: 0xffdca2, emissive: 0xffb45c, emissiveIntensity: 0.35, roughness: 0.4 })
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), mat); b.scale.set(0.7, 0.6, 1.5)
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 5), mat); t.rotation.x = Math.PI * 0.5; t.position.z = 0.45
      mesh.add(b, t, glowDisc('#ffd58a', 1.5, 0.4))
      mesh.position.set(x, -1.4, z)
      this.scene.add(mesh)
      this.babies.push({ id: `baby-${i}`, mesh, pos: mesh.position, following: false, rescued: false, phase: i * 2 })
    }
    // Personajes NPC
    const npcDefs = [
      ['guia', 'Sora, el Koi Anciano', 3, -5],
      ['guardiana', 'Née, Guardiana del Vivero', -30, 29],
      ['sabio', 'Ishi, Espíritu de Piedra', 33, -21],
      ['eco', 'Eco de la Luna', 28, 27],
    ]
    for (const [key, name, x, z] of npcDefs) {
      const col = CHARACTERS[key].color
      const mesh = new THREE.Group()
      const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.35 })
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 9), mat); body.scale.set(0.75, 0.7, 1.8)
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 6), mat); tail.rotation.x = Math.PI * 0.5; tail.position.z = 1.1
      mesh.add(body, tail, glowDisc(col, 3.2, 0.45))
      mesh.position.set(x, -1.35, z)
      this.scene.add(mesh)
      this.npcs.push({ key, name, mesh, pos: mesh.position, phase: this.r() * 6 })
    }
    // Runas del Templo (Luna → Agua → Llama)
    const runeDefs = [
      { id: 'luna', symbol: '☾', color: '#8fe9ff', x: 29, z: -29 },
      { id: 'agua', symbol: '≈', color: '#5dffb3', x: 37, z: -29 },
      { id: 'llama', symbol: '✦', color: '#ffb45c', x: 33, z: -21 },
    ]
    for (const d of runeDefs) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128
      const g = cv.getContext('2d')
      g.fillStyle = '#1d273a'; g.fillRect(0, 0, 128, 128)
      g.strokeStyle = d.color; g.lineWidth = 5; g.strokeRect(8, 8, 112, 112)
      g.fillStyle = d.color; g.font = 'bold 64px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.symbol, 64, 66)
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.4, 7), new THREE.MeshStandardMaterial({ color: 0x556374, roughness: 0.9 }))
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }))
      face.position.y = 1.0
      const mesh = new THREE.Group()
      mesh.add(ped, face, glowDisc(d.color, 2.6, 0.25))
      mesh.position.set(d.x, this.world.floorHeight(d.x, d.z) + 0.8, d.z)
      this.scene.add(mesh)
      this.runes.push({ ...d, mesh, pos: mesh.position, active: false })
    }
    // Anclas de sombra en el Corazón
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4
      const x = 28 + Math.cos(a) * 7.5, z = 30 + Math.sin(a) * 7.5
      const mesh = new THREE.Group()
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), new THREE.MeshStandardMaterial({ color: 0x8a4dff, emissive: 0x6020c0, emissiveIntensity: 0.7, roughness: 0.4 }))
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.08, 6, 20), new THREE.MeshBasicMaterial({ color: 0xc28bff, transparent: true, opacity: 0.7 }))
      ring.rotation.x = Math.PI * 0.5
      mesh.add(core, ring, glowDisc('#a96bff', 4, 0.45))
      mesh.position.set(x, -1.8, z)
      this.scene.add(mesh)
      this.anchors.push({ id: `anchor-${i}`, mesh, pos: mesh.position, purified: false, phase: i * 2 })
    }
    // Recuerdos coleccionables (secretos)
    const memSpots = [[0, -18], [-40, -27], [33, -25], [-30, 33], [28, 34], [0, 0]]
    for (let i = 0; i < memSpots.length; i++) {
      const [x, z] = memSpots[i]
      const mesh = new THREE.Group()
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb45c, emissiveIntensity: 0.6, metalness: 0.3, roughness: 0.3 }))
      mesh.add(shard, glowDisc('#ffe08a', 2.4, 0.5))
      mesh.position.set(x, -1.6, z)
      this.scene.add(mesh)
      this.memories.push({ id: `recuerdo-${i + 1}`, mesh, pos: mesh.position, collected: false, phase: i })
    }
  }

  spawnLantern(zone, respawn = false) {
    const r = this.r
    const ang = r() * Math.PI * 2, rad = 2.5 + r() * (zone.radius - 4)
    const x = zone.x + Math.cos(ang) * rad, z = zone.z + Math.sin(ang) * rad
    const mesh = new THREE.Group()
    const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.45, 8), new THREE.MeshStandardMaterial({ color: 0xffb45c, emissive: 0xff9a40, emissiveIntensity: 0.9, roughness: 0.4 }))
    lotus.rotation.x = Math.PI
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff3dc }))
    core.position.y = 0.2
    mesh.add(lotus, core, glowDisc('#ffb45c', 2.8, 0.65))
    mesh.position.set(x, -0.35 - r() * 0.9, z)
    this.scene.add(mesh)
    this.lanterns.push({ mesh, pos: mesh.position, zone: zone.id, active: true, phase: r() * 6, respawn })
    return mesh
  }

  spawnPearl(zone) {
    const r = this.r
    const ang = r() * Math.PI * 2, rad = 3 + r() * (zone.radius - 5)
    const mesh = new THREE.Group()
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshStandardMaterial({ color: 0xbef4ff, emissive: 0x4fd8ff, emissiveIntensity: 0.8, metalness: 0.2, roughness: 0.2 }))
    mesh.add(pearl, glowDisc('#8fe9ff', 2.6, 0.55))
    mesh.position.set(zone.x + Math.cos(ang) * rad, -1.2 - r(), zone.z + Math.sin(ang) * rad)
    this.scene.add(mesh)
    this.pearls.push({ mesh, pos: mesh.position, active: true, respawnTimer: 0, phase: r() * 6 })
  }

  spawnShadow(zone, idx) {
    const r = this.r
    const mesh = new THREE.Group()
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3b1c66, emissive: 0x7b2fd4, emissiveIntensity: 0.45, transparent: true, opacity: 0.88, roughness: 0.6 }))
    body.scale.set(0.9, 1.15, 1.3)
    for (let k = 0; k < 3; k++) {
      const tendril = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 5), new THREE.MeshBasicMaterial({ color: 0x8d52e8, transparent: true, opacity: 0.55 }))
      tendril.position.set((k - 1) * 0.36, -0.65, 0.2)
      tendril.rotation.z = (k - 1) * 0.25
      mesh.add(tendril)
    }
    mesh.add(body, glowDisc('#9c5cff', 3.4, 0.4))
    mesh.position.set(zone.x + (r() - 0.5) * 10, -1.8 - r() * 1.5, zone.z + (r() - 0.5) * 10)
    this.scene.add(mesh)
    this.shadows.push({ mesh, pos: mesh.position, vel: new THREE.Vector3(), zone, patrol: new THREE.Vector3(mesh.position.x, mesh.position.y, mesh.position.z), phase: idx * 1.7, speed: 1.5 + idx * 0.14 })
  }

  /** Elimina faroles de una zona al completar su misión (para no duplicar). */
  clearLanterns(zoneId) {
    for (const l of this.lanterns) {
      if (l.zone === zoneId && l.active) { l.active = false; l.mesh.visible = false }
    }
  }

  update(dt, game) {
    this.time += dt
    const player = game.playerPos
    const t = this.time
    const within = (p, dist) => p.distanceTo(player) < dist

    // Faroles flotantes
    for (const l of this.lanterns) {
      if (!l.active) continue
      l.mesh.position.y += Math.sin(t * 1.8 + l.phase) * dt * 0.12
      l.mesh.rotation.y += dt * 0.5
      if (within(l.pos, 1.45)) {
        l.active = false
        l.mesh.visible = false
        this.cb.onLantern?.(l)
        if (l.respawn) setTimeout(() => { l.active = true; l.mesh.visible = true }, 18000)
      }
    }
    // Perlas
    for (const p of this.pearls) {
      if (!p.active) { p.respawnTimer -= dt; if (p.respawnTimer <= 0) { p.active = true; p.mesh.visible = true }; continue }
      p.mesh.rotation.y += dt * 0.9
      p.mesh.position.y += Math.sin(t * 2 + p.phase) * dt * 0.1
      if (within(p.pos, 1.4)) {
        p.active = false; p.mesh.visible = false; p.respawnTimer = 22
        this.cb.onPearl?.(p)
      }
    }
    // Recuerdos
    for (const m of this.memories) {
      if (m.collected) continue
      m.mesh.rotation.y += dt * 1.2
      m.mesh.position.y += Math.sin(t * 1.5 + m.phase) * dt * 0.08
      if (within(m.pos, 1.5)) {
        m.collected = true; m.mesh.visible = false
        this.cb.onMemory?.(m)
      }
    }
    // NPCs (animación suave)
    for (const n of this.npcs) {
      n.mesh.rotation.y = Math.sin(t * 0.6 + n.phase) * 0.3
      n.mesh.position.y = -1.35 + Math.sin(t * 1.2 + n.phase) * 0.12
    }
    // Runas
    for (const rune of this.runes) {
      rune.mesh.rotation.y += dt * (rune.active ? 1.4 : 0.25)
      if (game.missionId === 'm3' && !rune.active && within(rune.pos, 2.2)) this.cb.onRune?.(rune)
    }
    // Anclas de sombra
    for (const a of this.anchors) {
      if (a.purified) continue
      a.mesh.rotation.y += dt * 0.8
      a.mesh.position.y = -1.8 + Math.sin(t * 1.4 + a.phase) * 0.2
      if (game.missionId === 'm5' && within(a.pos, 2.1) && game.hasShieldOrEnergy()) this.cb.onAnchor?.(a)
    }
    // Alevines
    for (const b of this.babies) {
      if (b.rescued) continue
      if (!b.following && within(b.pos, 2.5)) {
        b.following = true
        this.cb.onBabyFollow?.(b)
      }
      if (b.following) {
        const lead = player.clone().add(new THREE.Vector3(Math.sin(b.phase) * 1.4, -0.3, Math.cos(b.phase) * 1.4))
        b.pos.lerp(lead, Math.min(1, dt * 2.4))
        b.mesh.lookAt(player.x, b.pos.y, player.z)
        const safe = ZONES.find((z) => z.id === 'vivero')
        if (Math.hypot(b.pos.x - safe.x, b.pos.z - safe.z) < safe.radius * 0.8) {
          b.rescued = true
          this.cb.onBabySafe?.(b)
        }
      } else {
        b.mesh.position.y = -1.4 + Math.sin(t * 1.7 + b.phase) * 0.14
        b.mesh.rotation.y += dt * 0.3
      }
    }
    // Bancos de peces (cohesión / separación / huida / seguimiento)
    for (let i = 0; i < this.school.length; i++) {
      const f = this.school[i]
      const force = new THREE.Vector3()
      let cx = 0, cy = 0, cz = 0, count = 0
      for (let j = 0; j < this.school.length; j++) {
        if (i === j) continue
        const o = this.school[j]
        const d = f.pos.distanceTo(o.pos)
        if (d < 7 && o.zone === f.zone) { cx += o.pos.x; cy += o.pos.y; cz += o.pos.z; count++ }
        if (d < 1.4 && d > 0.01) force.add(f.pos.clone().sub(o.pos).normalize().multiplyScalar(0.9 / d))
      }
      if (count) {
        const center = new THREE.Vector3(cx / count, cy / count, cz / count)
        force.add(center.sub(f.pos).multiplyScalar(0.18))
      }
      // Huir de sombras cercanas
      for (const s of this.shadows) {
        const d = f.pos.distanceTo(s.pos)
        if (d < 7) force.add(f.pos.clone().sub(s.pos).normalize().multiplyScalar(2.4))
      }
      // Seguir al jugador si está cerca y no hay peligro
      const dp = f.pos.distanceTo(player)
      if (dp < 6 && dp > 2.2) force.add(player.clone().sub(f.pos).multiplyScalar(0.14))
      // Permanecer en su zona
      const zc = new THREE.Vector3(f.zone.x, -2, f.zone.z)
      const dz = Math.hypot(f.pos.x - zc.x, f.pos.z - zc.z)
      if (dz > f.zone.radius * 0.85) force.add(zc.sub(f.pos).setY(0).multiplyScalar(0.35))
      force.y += Math.sin(t * 1.2 + f.phase) * 0.12 - (f.pos.y + 2.2) * 0.08
      f.vel.add(force.multiplyScalar(dt)).multiplyScalar(Math.exp(-dt * 1.1))
      const max = 2.6
      if (f.vel.length() > max) f.vel.setLength(max)
      f.pos.addScaledVector(f.vel, dt)
      f.mesh.position.copy(f.pos)
      if (f.vel.lengthSq() > 0.02) f.mesh.lookAt(f.pos.clone().add(f.vel))
    }
    // Sombras: patrullaje + persecución
    for (const s of this.shadows) {
      const d = s.pos.distanceTo(player)
      const chase = d < 11 && game.missionActive
      const dest = chase ? player : s.patrol
      const dir = dest.clone().sub(s.pos)
      if (!chase && dir.length() < 2) {
        s.patrol.set(s.zone.x + (this.r() - 0.5) * s.zone.radius * 1.4, -1.8 - this.r() * 2, s.zone.z + (this.r() - 0.5) * s.zone.radius * 1.4)
      }
      if (dir.lengthSq() > 0.01) {
        dir.normalize().multiplyScalar((chase ? s.speed * 1.55 : s.speed * 0.65) * dt)
        s.vel.lerp(dir, Math.min(1, dt * 2))
      }
      s.pos.addScaledVector(s.vel, dt)
      s.pos.y = THREE.MathUtils.clamp(s.pos.y, -4.2, -0.9)
      s.mesh.rotation.y += dt * 0.7
      s.mesh.rotation.z = Math.sin(t * 2 + s.phase) * 0.15
      if (d < 1.45 && game.missionActive) this.cb.onShadowHit?.(s)
    }
  }
}
