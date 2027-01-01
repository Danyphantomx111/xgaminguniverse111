// Pez koi 3D procedural: cuerpo con ondulación de columna, escamas, aletas animadas,
// cola articulada, reflejos, burbujas, brillo y personalización.

import * as THREE from 'three'
import { SKINS } from './config.js'

function makeScaleTexture(skin) {
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = 128
  const g = cv.getContext('2d')
  g.fillStyle = skin.base
  g.fillRect(0, 0, 256, 128)

  // Patrón de manchas / franjas según variedad
  g.save()
  if (skin.patternType === 'blotch') {
    const spots = [[38, 46, 30], [92, 74, 36], [148, 40, 32], [200, 82, 28], [234, 48, 20]]
    for (const [x, y, r] of spots) {
      g.fillStyle = skin.pattern
      g.beginPath()
      g.ellipse(x, y, r, r * 0.78, 0.4, 0, Math.PI * 2)
      g.fill()
    }
    if (skin.accent) {
      g.fillStyle = skin.accent
      for (const [x, y, r] of [[70, 34, 13], [176, 88, 11]]) {
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
      }
    }
  } else if (skin.patternType === 'stripes') {
    g.fillStyle = skin.pattern
    for (let x = 20; x < 250; x += 46) {
      g.beginPath()
      g.moveTo(x, 0); g.lineTo(x + 20, 0); g.lineTo(x + 10, 128); g.lineTo(x - 12, 128)
      g.closePath(); g.fill()
    }
  } else {
    const grad = g.createLinearGradient(0, 0, 0, 128)
    grad.addColorStop(0, skin.pattern)
    grad.addColorStop(0.5, skin.base)
    grad.addColorStop(1, skin.pattern)
    g.fillStyle = grad
    g.fillRect(0, 0, 256, 128)
  }
  g.restore()

  // Escamas: arcos traslúcidos en diagonal
  g.strokeStyle = 'rgba(255,255,255,0.19)'
  g.lineWidth = 1.2
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 22; col++) {
      const x = col * 13 + (row % 2) * 6.5
      const y = row * 11
      g.beginPath()
      g.arc(x, y, 7, 0.15 * Math.PI, 0.85 * Math.PI)
      g.stroke()
    }
  }
  // Línea lateral
  g.strokeStyle = 'rgba(255,255,255,0.35)'
  g.lineWidth = 2
  g.beginPath(); g.moveTo(10, 64); g.quadraticCurveTo(128, 70, 246, 64); g.stroke()

  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

function makeGlowTexture(color) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 128
  const g = cv.getContext('2d')
  const grd = g.createRadialGradient(64, 64, 2, 64, 64, 62)
  grd.addColorStop(0, color)
  grd.addColorStop(0.35, color + '88')
  grd.addColorStop(1, color + '00')
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(cv)
}

function makeFinShape(length, height, color, opacity = 0.85) {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0)
  shape.quadraticCurveTo(length * 0.45, height * 0.6, length, height)
  shape.quadraticCurveTo(length * 0.7, -height * 0.2, 0, 0)
  const geo = new THREE.ShapeGeometry(shape, 10)
  const mat = new THREE.MeshStandardMaterial({
    color, transparent: true, opacity, side: THREE.DoubleSide,
    roughness: 0.35, metalness: 0.05, emissive: new THREE.Color(color), emissiveIntensity: 0.12,
  })
  return new THREE.Mesh(geo, mat)
}

export class Koi {
  constructor(save) {
    this.group = new THREE.Group()
    this.velocity = new THREE.Vector3()
    this.phase = 0
    this.speed = 0
    this.bubbles = []
    this.bubbleTimer = 0
    this.skinKey = save.skin || 'kohaku'
    this.size = save.size || 1
    this.glowEnabled = save.glow !== false
    this.accessory = save.accessory || 'none'

    // Geometría paramétrica del cuerpo (anillos a lo largo del eje Z)
    this.rings = 18
    this.sides = 14
    this.length = 3.1
    this.base = []
    const positions = []
    const uvs = []
    const indices = []
    for (let i = 0; i <= this.rings; i++) {
      const t = i / this.rings
      const z = -this.length * 0.5 + t * this.length
      // Perfil anatómico: cabeza redondeada, vientre ancho, pedúnculo estrecho
      const width = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.85) * 0.48 + (t < 0.08 ? 0.12 : 0)
      const height = width * 0.76 + 0.04
      for (let j = 0; j <= this.sides; j++) {
        const a = (j / this.sides) * Math.PI * 2
        const x = Math.cos(a) * width
        const y = Math.sin(a) * height
        this.base.push({ x, y, z, t })
        positions.push(x, y, z)
        uvs.push(t, j / this.sides)
      }
    }
    for (let i = 0; i < this.rings; i++) {
      for (let j = 0; j < this.sides; j++) {
        const a = i * (this.sides + 1) + j
        const b = a + this.sides + 1
        indices.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
    this.bodyGeo = new THREE.BufferGeometry()
    this.bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    this.bodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    this.bodyGeo.setIndex(indices)
    this.bodyGeo.computeVertexNormals()

    this.bodyMat = new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.08, side: THREE.DoubleSide })
    this.body = new THREE.Mesh(this.bodyGeo, this.bodyMat)
    this.group.add(this.body)

    // Ojos y bigotes
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0d1420, roughness: 0.1, metalness: 0.4 })
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), eyeMat)
      eye.position.set(s * 0.32, 0.13, -1.16)
      this.group.add(eye)
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), shineMat)
      shine.position.set(s * 0.35, 0.165, -1.2)
      this.group.add(shine)
      const barbel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, 0.28, 5), eyeMat)
      barbel.position.set(s * 0.16, -0.08, -1.48)
      barbel.rotation.set(0.9, 0, s * 0.5)
      this.group.add(barbel)
    }

    // Aletas pectorales
    this.pectorals = []
    for (const s of [-1, 1]) {
      const fin = makeFinShape(0.75, 0.38, 0xfff0dc, 0.72)
      fin.position.set(s * 0.38, -0.06, -0.6)
      fin.rotation.set(Math.PI * 0.5, 0, s * 0.45)
      fin.scale.x = s
      this.group.add(fin)
      this.pectorals.push({ mesh: fin, side: s })
    }

    // Aleta dorsal
    this.dorsal = makeFinShape(1.0, 0.42, 0xffe9cc, 0.8)
    this.dorsal.position.set(0, 0.34, -0.35)
    this.dorsal.rotation.set(-0.25, Math.PI * 0.5, 0)
    this.group.add(this.dorsal)

    // Cola articulada (dos lóbulos)
    this.tailPivot = new THREE.Group()
    this.tailPivot.position.set(0, 0, this.length * 0.5 - 0.18)
    const upper = makeFinShape(0.95, 0.55, 0xfff0d8, 0.85)
    upper.rotation.set(0, Math.PI * 0.5, 0.5)
    upper.position.set(0, 0.04, 0)
    const lower = makeFinShape(0.82, 0.45, 0xfff0d8, 0.8)
    lower.rotation.set(0, Math.PI * 0.5, -0.55)
    lower.position.set(0, -0.04, 0)
    this.tailPivot.add(upper, lower)
    this.group.add(this.tailPivot)

    // Halo luminoso
    this.glowMat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 })
    this.glowSprite = new THREE.Sprite(this.glowMat)
    this.glowSprite.scale.set(4.8, 3.2, 1)
    this.group.add(this.glowSprite)

    this.accGroup = new THREE.Group()
    this.group.add(this.accGroup)

    // Burbujas de natación
    this.bubbleGeo = new THREE.SphereGeometry(0.045, 6, 6)
    this.bubbleMat = new THREE.MeshBasicMaterial({ color: 0xc8f4ff, transparent: true, opacity: 0.45 })
    this.bubbleRoot = new THREE.Group()

    this.applyCustomization({ skin: this.skinKey, accessory: this.accessory, size: this.size, glow: this.glowEnabled })
  }

  applyCustomization({ skin, accessory, size, glow }) {
    this.skinKey = SKINS[skin] ? skin : 'kohaku'
    const def = SKINS[this.skinKey]
    this.bodyMat.map?.dispose()
    this.bodyMat.map = makeScaleTexture(def)
    this.bodyMat.emissive = new THREE.Color(def.glow)
    this.bodyMat.emissiveIntensity = glow === false ? 0.04 : 0.22
    this.bodyMat.needsUpdate = true
    this.glowMat.map?.dispose()
    this.glowMat.map = makeGlowTexture(def.glow)
    this.glowMat.needsUpdate = true
    this.glowSprite.visible = glow !== false
    this.glowEnabled = glow !== false
    this.size = Number(size) || 1
    this.group.scale.setScalar(this.size)
    this.accessory = accessory || 'none'
    this.accGroup.clear()
    if (this.accessory === 'halo') {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.035, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: 0.85 })
      )
      ring.rotation.x = Math.PI * 0.5
      ring.position.set(0, 0.62, -0.5)
      this.accGroup.add(ring)
    } else if (this.accessory === 'crown') {
      const crown = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.045, 6, 16),
        new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb45c, emissiveIntensity: 0.5, metalness: 0.6 })
      )
      crown.rotation.x = Math.PI * 0.5
      crown.position.set(0, 0.32, -1.15)
      this.accGroup.add(crown)
    } else if (this.accessory === 'ribbon') {
      for (const s of [-1, 1]) {
        const rib = makeFinShape(0.9, 0.16, 0xffb7d5, 0.9)
        rib.position.set(s * 0.12, 0.1, -1.35)
        rib.rotation.set(0, s * 0.35, Math.PI * 0.5)
        this.accGroup.add(rib)
      }
    }
  }

  update(dt, velocity, time) {
    const spd = velocity.length()
    this.speed = THREE.MathUtils.lerp(this.speed, spd, Math.min(1, dt * 5))
    this.phase += dt * (4.5 + this.speed * 2.1)

    // Ondulación de la columna: mayor amplitud hacia la cola
    const pos = this.bodyGeo.attributes.position
    const amp = 0.045 + Math.min(0.28, this.speed * 0.055)
    const freq = 5.2
    for (let i = 0; i < this.base.length; i++) {
      const b = this.base[i]
      const bend = Math.sin(b.t * freq - this.phase) * amp * Math.pow(b.t, 1.45)
      pos.setXYZ(i, b.x + bend, b.y + Math.sin(this.phase * 0.6 + b.t * 3) * 0.008, b.z)
    }
    pos.needsUpdate = true
    this.bodyGeo.computeVertexNormals()

    this.tailPivot.rotation.y = Math.sin(this.phase - 1.2) * (0.22 + Math.min(0.4, this.speed * 0.05))
    for (const p of this.pectorals) {
      p.mesh.rotation.z = p.side * (0.45 + Math.sin(this.phase * 0.8 + p.side) * 0.16)
    }
    this.dorsal.rotation.z = Math.sin(this.phase * 0.7) * 0.06

    // Orientación natural hacia la velocidad
    if (spd > 0.08) {
      const desired = Math.atan2(-velocity.x, -velocity.z)
      let diff = desired - this.group.rotation.y
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      this.group.rotation.y += diff * Math.min(1, dt * 7)
      const pitch = THREE.MathUtils.clamp(-velocity.y * 0.06, -0.35, 0.35)
      this.group.rotation.x = THREE.MathUtils.lerp(this.group.rotation.x, pitch, Math.min(1, dt * 5))
      const bank = THREE.MathUtils.clamp(-diff * 0.8, -0.35, 0.35)
      this.group.rotation.z = THREE.MathUtils.lerp(this.group.rotation.z, bank, Math.min(1, dt * 5))
    }

    // Burbujas al acelerar
    this.bubbleTimer -= dt
    if (spd > 3.2 && this.bubbleTimer <= 0 && this.bubbles.length < 18) {
      this.bubbleTimer = 0.14
      const m = new THREE.Mesh(this.bubbleGeo, this.bubbleMat)
      m.position.copy(this.group.position)
      m.position.z += 1.2 * this.size
      m.position.x += (Math.random() - 0.5) * 0.5
      this.bubbleRoot.add(m)
      this.bubbles.push({ mesh: m, life: 1.6, vy: 0.9 + Math.random() * 0.6 })
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i]
      b.life -= dt
      b.mesh.position.y += b.vy * dt
      b.mesh.scale.setScalar(Math.max(0.1, b.life / 1.6))
      if (b.life <= 0) {
        this.bubbleRoot.remove(b.mesh)
        this.bubbles.splice(i, 1)
      }
    }
  }
}
