// Mundo galáctico 3D: estrellas con luminosidad variable, nebulosas volumétricas,
// planetas con atmósferas, cinturón de asteroides instanciado y nave koi detallada.

import * as THREE from 'three'
import { SECTORS, SPACE_QUALITY } from './config.js'

function seeded(n) {
  let s = n | 0
  return () => { s = (s * 1664525 + 1013904223) | 0; return ((s >>> 0) / 4294967296) }
}

function planetTexture(type) {
  const cv = document.createElement('canvas')
  cv.width = 256; cv.height = 128
  const g = cv.getContext('2d')
  const r = seeded(type.length * 9173)
  const palettes = {
    ocean: ['#123f6e', '#1e7ba8', '#5dd8c8', '#d9f3ff'],
    moon: ['#6b6470', '#a39aa4', '#d6cbc4', '#f2e6d6'],
    jade: ['#134b46', '#278b72', '#7ad8a8', '#f0e6b4'],
    violet: ['#2a174f', '#6b38a8', '#c07be8', '#f5d0ff'],
    rose: ['#4d1a3c', '#a34272', '#f093b8', '#ffe2ec'],
    sun: ['#a32c0c', '#e46617', '#ffc04a', '#fff6d2'],
    gold: ['#5a3b13', '#b37a22', '#f2c35c', '#fff0c0'],
  }
  const pal = palettes[type] || palettes.ocean
  const grad = g.createLinearGradient(0, 0, 0, 128)
  grad.addColorStop(0, pal[0]); grad.addColorStop(0.35, pal[1]); grad.addColorStop(0.65, pal[2]); grad.addColorStop(1, pal[3])
  g.fillStyle = grad; g.fillRect(0, 0, 256, 128)
  for (let i = 0; i < 120; i++) {
    g.fillStyle = pal[Math.floor(r() * pal.length)] + ((r() * 0.35 + 0.1).toFixed(2))
    g.beginPath()
    g.ellipse(r() * 256, r() * 128, 4 + r() * 26, 2 + r() * 10, r() * 3, 0, Math.PI * 2)
    g.fill()
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  return tex
}

function nebulaTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 256
  const g = cv.getContext('2d')
  const r = seeded(424242)
  g.clearRect(0, 0, 256, 256)
  for (let i = 0; i < 26; i++) {
    const x = 60 + r() * 136, y = 60 + r() * 136, rad = 24 + r() * 70
    const gr = g.createRadialGradient(x, y, 2, x, y, rad)
    gr.addColorStop(0, `rgba(255,255,255,${(0.06 + r() * 0.14).toFixed(2)})`)
    gr.addColorStop(0.5, `rgba(255,255,255,${(0.02 + r() * 0.05).toFixed(2)})`)
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill()
  }
  return new THREE.CanvasTexture(cv)
}

function shipTexture() {
  const cv = document.createElement('canvas')
  cv.width = 256; cv.height = 128
  const g = cv.getContext('2d')
  g.fillStyle = '#e9eef5'; g.fillRect(0, 0, 256, 128)
  const r = seeded(777)
  for (const [x, y, rad, col] of [[50, 44, 28, '#e4572e'], [118, 82, 34, '#e4572e'], [186, 40, 24, '#20242e'], [220, 90, 18, '#e4572e']]) {
    g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rad, rad * 0.8, 0.4, 0, Math.PI * 2); g.fill()
  }
  g.strokeStyle = 'rgba(255,213,138,0.6)'; g.lineWidth = 3
  for (let x = 0; x < 256; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 8, 128); g.stroke() }
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const ATMOSPHERE_SHADER = {
  vertexShader: `varying vec3 vNormal; varying vec3 vView;
    void main(){ vNormal = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0);
      vView = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uColor; varying vec3 vNormal; varying vec3 vView;
    void main(){ float f = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.6);
      gl_FragColor = vec4(uColor, f * 0.9); }`,
}

export class SpaceWorld {
  constructor(renderer, qualityName = 'medium', reducedMotion = false) {
    this.renderer = renderer
    this.q = SPACE_QUALITY[qualityName] || SPACE_QUALITY.medium
    this.qualityName = qualityName
    this.reducedMotion = reducedMotion
    this.software = this.detectSoftwareRenderer()
    this.capabilities = this.readCapabilities()
    this.baseDpr = Math.min(window.devicePixelRatio || 1, this.q.dpr)
    this.dynScale = this.software ? 0.5 : 1
    this.frameAvg = 16
    this.adaptTimer = 0
    this.renderer.setPixelRatio(Math.max(0.4, this.baseDpr * this.dynScale))
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 600)
    this.elapsed = 0
    this.textures = { planet: {}, nebula: nebulaTexture(), ship: shipTexture() }
    this.sectorGroup = new THREE.Group()
    this.scene.add(this.sectorGroup)
    this.planets = []
    this.asteroidData = []
    this.nebulaMeshes = []
    this.buildLights()
    this.buildStars()
    this.buildShip()
    this.loadSector('orbita')
    this.resize()
  }

  detectSoftwareRenderer() {
    try {
      const gl = this.renderer.getContext()
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
      return /swrast|llvmpipe|softpipe|swiftshader|software/i.test(name)
    } catch { return false }
  }

  readCapabilities() {
    try {
      const gl = this.renderer.getContext()
      return {
        webgl2: typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext,
        maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
        maxVertexAttribs: gl.getParameter(gl.MAX_VERTEX_ATTRIBS),
        software: this.software,
      }
    } catch { return { webgl2: false, maxTextureSize: 0, maxVertexAttribs: 0, software: this.software } }
  }

  /** Resolución adaptativa según tiempo de frame, compartida con el renderer global. */
  adaptResolution(dt) {
    if (dt <= 0 || dt > 0.5) return
    this.frameAvg = this.frameAvg * 0.92 + (dt * 1000) * 0.08
    this.adaptTimer += dt
    if (this.adaptTimer < 2) return
    this.adaptTimer = 0
    const min = this.software ? 0.4 : 0.65
    let next = this.dynScale
    if (this.frameAvg > 42) next = Math.max(min, this.dynScale - 0.12)
    else if (this.frameAvg < 18 && !this.software) next = Math.min(1, this.dynScale + 0.08)
    if (Math.abs(next - this.dynScale) > 0.01) {
      this.dynScale = next
      this.renderer.setPixelRatio(Math.max(0.4, this.baseDpr * this.dynScale))
    }
  }

  resize() {
    this.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight)
    this.camera.updateProjectionMatrix()
  }

  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xb6d8ff, 0x160b24, 0.85)
    this.key = new THREE.DirectionalLight(0xffe4b8, 1.55)
    this.key.position.set(40, 35, -30)
    this.rim = new THREE.DirectionalLight(0x7cf7ff, 0.7)
    this.rim.position.set(-35, -10, 25)
    this.shipLight = new THREE.PointLight(0xffd58a, 1.3, 36, 1.5)
    this.scene.add(this.hemi, this.key, this.rim, this.shipLight)
  }

  /** Una sola call de dibujo para miles de estrellas con tamaños y brillos distintos. */
  buildStars() {
    const n = this.q.stars
    const r = seeded(9001)
    const pos = new Float32Array(n * 3)
    const col = new Float32Array(n * 3)
    const size = new Float32Array(n)
    const phase = new Float32Array(n)
    const palette = [[1, 0.96, 0.88], [0.75, 0.9, 1], [1, 0.78, 0.6], [0.88, 0.8, 1], [0.7, 1, 0.92]]
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1), rad = 120 + r() * 320
      pos[i * 3] = Math.sin(b) * Math.cos(a) * rad
      pos[i * 3 + 1] = Math.cos(b) * rad
      pos[i * 3 + 2] = Math.sin(b) * Math.sin(a) * rad
      const c = palette[Math.floor(r() * palette.length)]
      const lum = 0.45 + Math.pow(r(), 2) * 1.4
      col[i * 3] = c[0] * lum; col[i * 3 + 1] = c[1] * lum; col[i * 3 + 2] = c[2] * lum
      size[i] = 0.6 + Math.pow(r(), 4) * 7.5
      phase[i] = r() * 6.28
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    this.starMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute vec3 aColor; attribute float aSize; attribute float aPhase;
        uniform float uTime; varying vec3 vColor; varying float vTw;
        void main(){ vColor = aColor; vTw = 0.75 + 0.25 * sin(uTime * 2.2 + aPhase);
          vec4 mv = modelViewMatrix * vec4(position,1.0);
          gl_PointSize = clamp(aSize * 180.0 / max(1.0, -mv.z), 1.0, 18.0);
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `
        varying vec3 vColor; varying float vTw;
        void main(){ float d = length(gl_PointCoord - vec2(0.5));
          float a = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(vColor, a * vTw); }`,
    })
    this.stars = new THREE.Points(geo, this.starMat)
    this.stars.frustumCulled = false
    this.scene.add(this.stars)
  }

  /** Nave «Arca del Koi»: casco con escamas, cabina, alas, aletas, motores y luces. */
  buildShip() {
    const g = new THREE.Group()
    const hull = new THREE.Mesh(
      new THREE.SphereGeometry(1, 18, 14),
      new THREE.MeshStandardMaterial({ map: this.textures.ship, roughness: 0.32, metalness: 0.45, emissive: 0x1b2c48, emissiveIntensity: 0.25 })
    )
    hull.scale.set(0.85, 0.55, 2.4)
    g.add(hull)

    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 2.1, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff0dc, metalness: 0.5, roughness: 0.3 })
    )
    nose.rotation.x = -Math.PI * 0.5
    nose.position.z = -3.1
    g.add(nose)

    const cockpit = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 14, 10),
      new THREE.MeshStandardMaterial({ color: 0x8fe9ff, emissive: 0x35b8ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.75, metalness: 0.2, roughness: 0.1 })
    )
    cockpit.scale.set(0.9, 0.7, 1.3)
    cockpit.position.set(0, 0.42, -0.8)
    g.add(cockpit)

    // Pequeño koi luminoso visible en la cabina
    const koi = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xffb45c, emissive: 0xffb45c, emissiveIntensity: 0.9 })
    )
    koi.scale.set(0.7, 0.6, 1.6)
    koi.position.set(0, 0.45, -0.85)
    g.add(koi)

    const wingMat = new THREE.MeshStandardMaterial({ color: 0xdce7f5, metalness: 0.6, roughness: 0.28, side: THREE.DoubleSide })
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 1.3), wingMat)
      wing.position.set(s * 1.6, -0.05, 0.6)
      wing.rotation.z = -s * 0.18
      wing.rotation.y = s * 0.22
      g.add(wing)
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: s < 0 ? 0x8fe9ff : 0xffb45c }))
      tip.position.set(s * 2.6, -0.2, 0.8)
      g.add(tip)
      // Motores
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.2, 10), new THREE.MeshStandardMaterial({ color: 0x5c6a7d, metalness: 0.75, roughness: 0.3 }))
      eng.rotation.x = Math.PI * 0.5
      eng.position.set(s * 0.78, -0.12, 2.2)
      g.add(eng)
    }
    const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 1.5), wingMat)
    dorsal.position.set(0, 0.72, 1.35)
    dorsal.rotation.x = -0.25
    g.add(dorsal)

    this.thrusters = []
    for (const s of [-1, 1]) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 2.4, 10),
        new THREE.MeshBasicMaterial({ color: 0x7cf7ff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false })
      )
      flame.rotation.x = Math.PI * 0.5
      flame.position.set(s * 0.78, -0.12, 3.8)
      g.add(flame)
      this.thrusters.push(flame)
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.04, 6, 28), new THREE.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: 0.4 }))
    halo.rotation.x = Math.PI * 0.5
    halo.position.z = 0.4
    g.add(halo)
    this.ship = g
    this.scene.add(g)
  }

  updateShip(dt, velocity, boost = false) {
    const spd = velocity.length()
    const target = boost ? 2.5 : 0.9 + spd * 0.06
    for (const f of this.thrusters) {
      f.scale.z = THREE.MathUtils.lerp(f.scale.z, target, Math.min(1, dt * 8))
      f.material.opacity = boost ? 0.95 : 0.6
    }
    this.shipLight.position.copy(this.ship.position).add(new THREE.Vector3(0, 2, -2))
    if (spd > 0.2) {
      const desired = Math.atan2(-velocity.x, -velocity.z)
      let diff = desired - this.ship.rotation.y
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      this.ship.rotation.y += diff * Math.min(1, dt * 5)
      this.ship.rotation.x = THREE.MathUtils.lerp(this.ship.rotation.x, THREE.MathUtils.clamp(-velocity.y * 0.025, -0.4, 0.4), Math.min(1, dt * 4))
      this.ship.rotation.z = THREE.MathUtils.lerp(this.ship.rotation.z, THREE.MathUtils.clamp(diff * 0.6, -0.4, 0.4), Math.min(1, dt * 4))
    }
  }

  clearSector() {
    for (const child of [...this.sectorGroup.children]) {
      this.sectorGroup.remove(child)
      child.traverse?.((o) => {
        if (o.geometry) o.geometry.dispose()
        if (o.material && o.material !== this.starMat) {
          const mats = Array.isArray(o.material) ? o.material : [o.material]
          for (const m of mats) m.dispose?.()
        }
      })
    }
    this.planets = []
    this.asteroidData = []
    this.nebulaMeshes = []
  }

  loadSector(sectorId) {
    this.clearSector()
    const sector = SECTORS.find((s) => s.id === sectorId) || SECTORS[0]
    this.sector = sector
    this.scene.fog = new THREE.FogExp2(sector.fog, 0.0014)
    this.scene.background = new THREE.Color(sector.tint)
    const r = seeded(sector.id.length * 31337 + 7)

    // Nebulosas volumétricas: capas aditivas a distintas profundidades
    for (let i = 0; i < this.q.nebulaLayers; i++) {
      const col = new THREE.Color(sector.nebula[i % sector.nebula.length])
      const mat = new THREE.SpriteMaterial({
        map: this.textures.nebula, color: col, transparent: true,
        opacity: 0.11 + r() * 0.13, blending: THREE.AdditiveBlending, depthWrite: false,
      })
      const sp = new THREE.Sprite(mat)
      sp.position.set((r() - 0.5) * 160, (r() - 0.5) * 80, -40 - r() * 220)
      const sc = 55 + r() * 110
      sp.scale.set(sc, sc * (0.6 + r() * 0.5), 1)
      this.sectorGroup.add(sp)
      this.nebulaMeshes.push({ mesh: sp, phase: r() * 6, drift: 0.2 + r() * 0.3 })
    }

    // Planetas con textura procedural, atmósfera Fresnel y anillos opcionales
    for (const def of sector.planets.slice(0, this.q.planets)) {
      if (!this.textures.planet[def.type]) this.textures.planet[def.type] = planetTexture(def.type)
      const group = new THREE.Group()
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(def.r, 28, 20),
        new THREE.MeshStandardMaterial({
          map: this.textures.planet[def.type], roughness: 0.85,
          emissive: new THREE.Color(def.type === 'sun' ? 0xff9a40 : 0x0b1220),
          emissiveIntensity: def.type === 'sun' ? 1.2 : 0.12,
        })
      )
      group.add(body)
      const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(def.r * 1.12, 24, 16),
        new THREE.ShaderMaterial({
          ...ATMOSPHERE_SHADER,
          uniforms: { uColor: { value: new THREE.Color(def.atmosphere) } },
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
        })
      )
      group.add(atmo)
      if (def.ring) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(def.r * 1.35, def.r * 2.05, 48),
          new THREE.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
        )
        ring.rotation.x = Math.PI * 0.42
        group.add(ring)
      }
      group.position.set(def.x, def.y, def.z)
      this.sectorGroup.add(group)
      this.planets.push({ def, group, body })
    }

    // Cinturón de asteroides en una sola InstancedMesh (1 draw call)
    const n = this.q.asteroids
    const geo = new THREE.DodecahedronGeometry(1, 0)
    const mat = new THREE.MeshStandardMaterial({ color: 0x8b94a3, roughness: 0.95, metalness: 0.08 })
    const inst = new THREE.InstancedMesh(geo, mat, n)
    const dummy = new THREE.Object3D()
    this.asteroidData = []
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, rad = 24 + r() * 68
      const item = {
        x: Math.cos(a) * rad, y: (r() - 0.5) * 22, z: Math.sin(a) * rad - 20,
        s: 0.5 + Math.pow(r(), 2) * 3.2, rx: r() * 6, ry: r() * 6, spin: (r() - 0.5) * 0.6, orbit: (r() - 0.5) * 0.04,
      }
      this.asteroidData.push(item)
      dummy.position.set(item.x, item.y, item.z)
      dummy.rotation.set(item.rx, item.ry, 0)
      dummy.scale.setScalar(item.s)
      dummy.updateMatrix()
      inst.setMatrixAt(i, dummy.matrix)
    }
    inst.instanceMatrix.needsUpdate = true
    this.asteroidMesh = inst
    this.sectorGroup.add(inst)

    // Agujero de gusano del sector (anillo con halo y vórtice)
    const w = sector.wormhole
    const wg = new THREE.Group()
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(5.2, 0.45, 10, 40),
      new THREE.MeshBasicMaterial({ color: w.color, transparent: true, opacity: 0.9 })
    )
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(5.4, 8.4, 40),
      new THREE.MeshBasicMaterial({ color: w.color, transparent: true, opacity: 0.22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    const core = new THREE.Mesh(
      new THREE.CircleGeometry(4.9, 32),
      new THREE.ShaderMaterial({
        transparent: true, side: THREE.DoubleSide, depthWrite: false,
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(w.color) } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec2 vUv;
          void main(){ vec2 p = vUv - 0.5; float d = length(p); float a = atan(p.y,p.x);
            float sw = sin(a*6.0 - uTime*3.0 + d*18.0)*0.5+0.5;
            float edge = smoothstep(0.5,0.12,d);
            gl_FragColor = vec4(uColor*(0.5+sw), edge*0.72); }`,
      })
    )
    wg.add(ring, halo, core)
    wg.position.set(w.x, w.y, w.z)
    this.wormhole = { def: w, group: wg, core }
    this.sectorGroup.add(wg)
    this.texturesLoaded = Object.keys(this.textures.planet).length + 2
  }

  update(dt, velocity, boost) {
    this.elapsed += dt
    const t = this.elapsed
    this.starMat.uniforms.uTime.value = t
    if (!this.reducedMotion) {
      this.stars.rotation.y += dt * 0.004
      for (const n of this.nebulaMeshes) {
        n.mesh.material.rotation += dt * 0.01 * n.drift
        n.mesh.position.x += Math.sin(t * 0.15 + n.phase) * dt * 0.4
      }
      for (const p of this.planets) p.body.rotation.y += dt * 0.06
      if (this.wormhole) {
        this.wormhole.group.rotation.y += dt * 0.25
        this.wormhole.core.material.uniforms.uTime.value = t
      }
      if (this.asteroidMesh) {
        const dummy = new THREE.Object3D()
        const step = Math.max(1, Math.floor(this.asteroidData.length / 45))
        for (let i = 0; i < this.asteroidData.length; i += step) {
          const a = this.asteroidData[i]
          a.rx += a.spin * dt; a.ry += a.spin * dt * 0.7
          dummy.position.set(a.x, a.y, a.z)
          dummy.rotation.set(a.rx, a.ry, 0)
          dummy.scale.setScalar(a.s)
          dummy.updateMatrix()
          this.asteroidMesh.setMatrixAt(i, dummy.matrix)
        }
        this.asteroidMesh.instanceMatrix.needsUpdate = true
      }
    }
    this.updateShip(dt, velocity, boost)
  }

  /** Colisión esférica con planetas y asteroides cercanos. */
  checkCollision(pos, shipRadius = 1.6) {
    for (const p of this.planets) {
      const d = pos.distanceTo(p.group.position)
      if (d < p.def.r + shipRadius) return { kind: 'planet', name: p.def.name }
    }
    for (const a of this.asteroidData) {
      const dx = pos.x - a.x, dy = pos.y - a.y, dz = pos.z - a.z
      if (dx * dx + dy * dy + dz * dz < (a.s + shipRadius) ** 2) return { kind: 'asteroid' }
    }
    return null
  }

  getMetrics() {
    const info = this.renderer.info
    return {
      calls: info.render.calls,
      triangles: info.render.triangles,
      textures: info.memory.textures,
      geometries: info.memory.geometries,
      proceduralTextures: this.texturesLoaded || 0,
    }
  }

  dispose() {
    this.clearSector()
    this.stars.geometry.dispose(); this.starMat.dispose()
    this.textures.nebula.dispose(); this.textures.ship.dispose()
    for (const k of Object.keys(this.textures.planet)) this.textures.planet[k].dispose()
  }
}
