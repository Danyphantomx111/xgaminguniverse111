// Mundo 3D: El Jardín de la Luna. Agua animada, reflejos, flora, ruinas,
// cuevas, iluminación cinematográfica y ciclo día / atardecer / noche.

import * as THREE from 'three'
import { QUALITY, WORLD_RADIUS, ZONES } from './config.js'

function seeded(n) {
  let s = n | 0
  return () => { s = (s * 1664525 + 1013904223) | 0; return ((s >>> 0) / 4294967296) }
}

function makeFloorTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const g = cv.getContext('2d')
  const r = seeded(77)
  g.fillStyle = '#1b3340'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 1600; i++) {
    const x = r() * 512, y = r() * 512, rad = 1 + r() * 6
    const shade = 22 + Math.floor(r() * 38)
    g.fillStyle = `rgba(${shade + 10},${shade + 30},${shade + 38},${0.18 + r() * 0.25})`
    g.beginPath(); g.ellipse(x, y, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2); g.fill()
  }
  // Cáusticas suaves
  g.strokeStyle = 'rgba(140,225,255,0.08)'
  g.lineWidth = 3
  for (let i = 0; i < 40; i++) {
    g.beginPath()
    g.arc(r() * 512, r() * 512, 18 + r() * 45, 0.2, 2.6)
    g.stroke()
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(9, 9)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function makeRuneTexture(symbol, color) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 128
  const g = cv.getContext('2d')
  g.fillStyle = '#1b2536'
  g.fillRect(0, 0, 128, 128)
  g.strokeStyle = color
  g.lineWidth = 6
  g.strokeRect(10, 10, 108, 108)
  g.fillStyle = color
  g.font = 'bold 62px serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(symbol, 64, 66)
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export class World {
  constructor(canvas, qualityName = 'medium') {
    this.canvas = canvas
    this.q = QUALITY[qualityName] || QUALITY.medium
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.q.antialias, alpha: false, powerPreference: 'high-performance' })
    this.baseDpr = Math.min(window.devicePixelRatio || 1, this.q.dpr)
    this.software = this.detectSoftwareRenderer()
    this.dynScale = this.software ? 0.42 : 1
    this.frameAvg = 16
    this.adaptTimer = 0
    this.renderer.setPixelRatio(Math.max(0.45, this.baseDpr * this.dynScale))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.12
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.shadowMap.enabled = this.q.shadows
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    this.scene = new THREE.Scene()
    this.scene.fog = new THREE.FogExp2(0x091a2b, 0.012)
    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 320)
    this.timeOfDay = 0.78 // noche inicial
    this.elapsed = 0

    this.buildSky()
    this.buildLights()
    this.buildWater()
    this.buildFloor()
    this.buildLandmarks()
    this.buildAmbientParticles()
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

  /** Resolución adaptativa: reduce pixelRatio si los frames superan ~40 ms. */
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
      this.resize()
    }
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / Math.max(1, h)
    this.camera.updateProjectionMatrix()
  }

  buildSky() {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTop: { value: new THREE.Color(0x040a1c) }, uBottom: { value: new THREE.Color(0x16314a) }, uMoon: { value: new THREE.Vector3(0.4, 0.55, -0.7) } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 uTop; uniform vec3 uBottom; uniform vec3 uMoon; varying vec3 vDir;
        void main(){
          float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 col = mix(uBottom, uTop, pow(h, 0.85));
          float m = max(dot(normalize(vDir), normalize(uMoon)), 0.0);
          col += vec3(0.95,0.87,0.7) * pow(m, 220.0) * 1.3;
          col += vec3(0.35,0.5,0.75) * pow(m, 14.0) * 0.22;
          float st = fract(sin(dot(floor(vDir.xy*260.0), vec2(12.9898,78.233))) * 43758.5453);
          col += vec3(step(0.9985, st) * 0.8) * smoothstep(0.1, 0.5, h);
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), this.skyMat)
    this.scene.add(this.sky)
  }

  buildLights() {
    this.hemi = new THREE.HemisphereLight(0x9fc8ff, 0x102030, 0.8)
    this.scene.add(this.hemi)
    this.moonLight = new THREE.DirectionalLight(0xcfe4ff, 1.1)
    this.moonLight.position.set(28, 48, -36)
    this.moonLight.castShadow = this.q.shadows
    if (this.q.shadows) {
      this.moonLight.shadow.mapSize.set(1024, 1024)
      this.moonLight.shadow.camera.left = -50
      this.moonLight.shadow.camera.right = 50
      this.moonLight.shadow.camera.top = 50
      this.moonLight.shadow.camera.bottom = -50
    }
    this.scene.add(this.moonLight)
    this.fill = new THREE.PointLight(0xffc784, 0.9, 45, 1.5)
    this.fill.position.set(0, 12, 0)
    this.scene.add(this.fill)
  }

  buildWater() {
    const seg = this.q.waterSeg
    this.waterMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      defines: this.software ? { LOW_FX: 1 } : {},
      uniforms: {
        uTime: { value: 0 },
        uTint: { value: new THREE.Color(0x2a6a88) },
        uMoon: { value: new THREE.Color(0xffe4b0) },
      },
      vertexShader: `
        uniform float uTime; varying vec2 vUv; varying vec3 vPos; varying float vWave;
        void main(){
          vUv = uv;
          vec3 p = position;
          float w = sin(p.x*0.28 + uTime*1.1)*0.14 + cos(p.y*0.35 - uTime*0.9)*0.11 + sin((p.x+p.y)*0.16 + uTime*0.6)*0.08;
          p.z += w;
          vWave = w; vPos = p;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
        }`,
      fragmentShader: `
        uniform float uTime; uniform vec3 uTint; uniform vec3 uMoon;
        varying vec2 vUv; varying vec3 vPos; varying float vWave;
        void main(){
          #ifdef LOW_FX
          gl_FragColor = vec4(uTint * (0.62 + 0.14*vWave), 0.46);
          return;
          #endif
          float ripple = sin(vPos.x*0.9 + uTime*1.8) * cos(vPos.y*0.8 - uTime*1.3);
          float streak = exp(-abs(vPos.x + sin(uTime*0.25)*3.0) * 0.16) * smoothstep(-45.0, 12.0, vPos.y);
          vec3 col = uTint * (0.55 + 0.22*ripple + 0.18*vWave);
          col += uMoon * streak * 0.55;
          float alpha = 0.44 + 0.12*ripple;
          gl_FragColor = vec4(col, clamp(alpha, 0.2, 0.72));
        }`,
    })
    const geo = new THREE.PlaneGeometry(WORLD_RADIUS * 2.1, WORLD_RADIUS * 2.1, seg, seg)
    this.water = new THREE.Mesh(geo, this.waterMat)
    this.water.rotation.x = -Math.PI * 0.5
    this.water.position.y = 0
    this.scene.add(this.water)
  }

  floorHeight(x, z) {
    return -5.2 + Math.sin(x * 0.11) * 0.7 + Math.cos(z * 0.13) * 0.7 - Math.min(1, Math.hypot(x, z) / 65) * 1.2
  }

  buildFloor() {
    const seg = 44
    const geo = new THREE.PlaneGeometry(WORLD_RADIUS * 2.2, WORLD_RADIUS * 2.2, seg, seg)
    geo.rotateX(-Math.PI * 0.5)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i)
      pos.setY(i, this.floorHeight(x, z))
    }
    geo.computeVertexNormals()
    const mat = new THREE.MeshStandardMaterial({ map: makeFloorTexture(), roughness: 0.92, metalness: 0.02 })
    this.floor = new THREE.Mesh(geo, mat)
    this.floor.receiveShadow = this.q.shadows
    this.scene.add(this.floor)

    // Borde del estanque (muro de piedra circular)
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(WORLD_RADIUS + 2, WORLD_RADIUS + 2, 9, 48, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x172836, side: THREE.BackSide, roughness: 0.95 })
    )
    wall.position.y = -1.5
    this.scene.add(wall)
  }

  addLily(x, z, scale = 1, flower = false, rand = seeded(1)) {
    const g = new THREE.Group()
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05 * scale, 1.05 * scale, 0.06, 14, 1, false, 0.18, Math.PI * 1.85),
      new THREE.MeshStandardMaterial({ color: 0x225744, roughness: 0.75, side: THREE.DoubleSide })
    )
    pad.rotation.y = rand() * Math.PI * 2
    g.add(pad)
    if (flower) {
      const petals = new THREE.Group()
      const mat = new THREE.MeshStandardMaterial({ color: 0xffb7cf, emissive: 0xff92b8, emissiveIntensity: 0.18, roughness: 0.5 })
      for (let i = 0; i < 6; i++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 7, 5), mat)
        p.scale.set(0.65, 0.35, 1.5)
        p.position.set(Math.cos(i * 1.047) * 0.34 * scale, 0.12, Math.sin(i * 1.047) * 0.34 * scale)
        p.rotation.y = -i * 1.047
        petals.add(p)
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.16 * scale, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a }))
      core.position.y = 0.16
      petals.add(core)
      g.add(petals)
    }
    g.position.set(x, -0.12 + rand() * 0.14, z)
    this.scene.add(g)
    return g
  }

  addRock(x, z, s = 1, rand = seeded(3)) {
    const geo = new THREE.DodecahedronGeometry(s, 1)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const f = 0.78 + rand() * 0.42
      pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f * 0.7, pos.getZ(i) * f)
    }
    geo.computeVertexNormals()
    const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x394b57, roughness: 0.95 }))
    rock.position.set(x, this.floorHeight(x, z) + s * 0.35, z)
    rock.rotation.y = rand() * 6
    rock.castShadow = this.q.shadows
    this.scene.add(rock)
    return rock
  }

  addStoneLantern(x, z) {
    const g = new THREE.Group()
    const mat = new THREE.MeshStandardMaterial({ color: 0x5c6772, roughness: 0.9 })
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.4, 6), mat)
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.9, 6), mat)
    post.position.y = 1.1
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshBasicMaterial({ color: 0xffd58a }))
    box.position.y = 2.35
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.5, 6), mat)
    roof.position.y = 2.95
    g.add(base, post, box, roof)
    g.position.set(x, -0.15, z)
    this.scene.add(g)
    return g
  }

  addTorii(x, z, rot = 0) {
    const g = new THREE.Group()
    const mat = new THREE.MeshStandardMaterial({ color: 0x9a3028, roughness: 0.65 })
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 6.2, 8), mat)
      p.position.set(s * 2.6, 2.4, 0)
      g.add(p)
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.5, 0.7), mat)
    top.position.y = 5.4
    const mid = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.36, 0.5), mat)
    mid.position.y = 4.35
    g.add(top, mid)
    g.position.set(x, -0.6, z)
    g.rotation.y = rot
    this.scene.add(g)
    return g
  }

  addBridge(x, z, rot = 0) {
    const g = new THREE.Group()
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b4530, roughness: 0.8 })
    for (let i = -5; i <= 5; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.55), wood)
      plank.position.set(0, 0.9 + Math.cos(i * 0.28) * 0.7, i * 0.62)
      g.add(plank)
    }
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 7), wood)
      rail.position.set(s * 1.15, 2.0, 0)
      g.add(rail)
      for (let i = -3; i <= 3; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), wood)
        post.position.set(s * 1.15, 1.5, i * 1.1)
        g.add(post)
      }
    }
    g.position.set(x, 0, z)
    g.rotation.y = rot
    this.scene.add(g)
    return g
  }

  addRoots(x, z, rand) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x3c2f26, roughness: 0.95 })
    for (let i = 0; i < 5; i++) {
      const pts = []
      const a = i * 1.25 + rand()
      for (let k = 0; k < 5; k++) {
        const r = 1 + k * 2.2
        pts.push(new THREE.Vector3(x + Math.cos(a + k * 0.22) * r, this.floorHeight(x, z) + 2.8 - k * 0.55, z + Math.sin(a + k * 0.22) * r))
      }
      const curve = new THREE.CatmullRomCurve3(pts)
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.22 + rand() * 0.18, 6, false), mat)
      this.scene.add(tube)
    }
    // Árbol sumergido
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, 7.5, 7), mat)
    trunk.position.set(x, this.floorHeight(x, z) + 3.4, z)
    trunk.rotation.z = 0.18
    this.scene.add(trunk)
  }

  addTemple(x, z) {
    const stone = new THREE.MeshStandardMaterial({ color: 0x586674, roughness: 0.9 })
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 0.9, 8), stone)
    plat.position.set(x, this.floorHeight(x, z) + 0.45, z)
    plat.receiveShadow = this.q.shadows
    this.scene.add(plat)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 5.2, 8), stone)
      col.position.set(x + Math.cos(a) * 6.4, this.floorHeight(x, z) + 3.2, z + Math.sin(a) * 6.4)
      col.castShadow = this.q.shadows
      this.scene.add(col)
    }
    const altar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.6), stone)
    altar.position.set(x, this.floorHeight(x, z) + 1.4, z)
    this.scene.add(altar)
    // Runa de inscripción sobre el altar
    const insc = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 1.8),
      new THREE.MeshBasicMaterial({ map: makeRuneTexture('☾', '#8fe9ff'), transparent: true, opacity: 0.9 })
    )
    insc.position.set(x, this.floorHeight(x, z) + 2.5, z + 0.9)
    this.scene.add(insc)
  }

  addCave(x, z) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x1a2731, roughness: 1, side: THREE.DoubleSide })
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 1.1, 8, 16, Math.PI), mat)
    arch.position.set(x, this.floorHeight(x, z) + 1.1, z)
    arch.rotation.y = 0.5
    this.scene.add(arch)
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 16),
      new THREE.MeshBasicMaterial({ color: 0x3ad9c8, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    )
    glow.position.set(x, this.floorHeight(x, z) + 1.4, z - 0.3)
    glow.rotation.y = 0.5
    this.scene.add(glow)
  }

  addHeartAltar(x, z) {
    const stone = new THREE.MeshStandardMaterial({ color: 0x3b4160, roughness: 0.85, metalness: 0.12 })
    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6, 1.1, 12), stone)
    base.position.set(x, this.floorHeight(x, z) + 0.55, z)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.16, 8, 36), new THREE.MeshBasicMaterial({ color: 0x8fe9ff }))
    ring.rotation.x = Math.PI * 0.5
    ring.position.set(x, this.floorHeight(x, z) + 1.2, z)
    const orb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.1, 2),
      new THREE.MeshStandardMaterial({ color: 0x8fe9ff, emissive: 0x4fb8ff, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 })
    )
    orb.position.set(x, this.floorHeight(x, z) + 2.6, z)
    this.heartOrb = orb
    this.scene.add(base, ring, orb)
  }

  buildLandmarks() {
    const r = seeded(2026)
    const deco = (n) => Math.max(3, Math.round(n * (this.software ? 0.42 : 1)))
    // Estanque de la Luna
    this.addTorii(0, -15, 0)
    this.addBridge(0, 8, Math.PI * 0.5)
    this.addStoneLantern(-8, -8)
    this.addStoneLantern(8, -8)
    for (let i = 0; i < deco(34); i++) {
      const a = r() * Math.PI * 2, rad = 6 + r() * 18
      this.addLily(Math.cos(a) * rad, Math.sin(a) * rad, 0.7 + r() * 0.8, r() > 0.72, r)
    }
    for (let i = 0; i < deco(22); i++) {
      const a = r() * Math.PI * 2, rad = 12 + r() * 44
      this.addRock(Math.cos(a) * rad, Math.sin(a) * rad, 0.7 + r() * 1.8, r)
    }

    // Bosque Sumergido
    for (let i = 0; i < deco(6); i++) this.addRoots(-33 + (r() - 0.5) * 18, -22 + (r() - 0.5) * 18, r)
    this.addCave(-43, -29)
    for (let i = 0; i < deco(14); i++) this.addLily(-33 + (r() - 0.5) * 26, -22 + (r() - 0.5) * 24, 0.6 + r() * 0.5, false, r)

    // Templo Olvidado
    this.addTemple(33, -25)
    for (let i = 0; i < deco(8); i++) this.addRock(33 + (r() - 0.5) * 24, -25 + (r() - 0.5) * 24, 0.8 + r(), r)

    // Vivero
    for (let i = 0; i < deco(20); i++) this.addLily(-30 + (r() - 0.5) * 24, 30 + (r() - 0.5) * 22, 0.7 + r() * 0.6, r() > 0.6, r)
    const reedMat = new THREE.MeshStandardMaterial({ color: 0x2f6b52, roughness: 0.85 })
    for (let i = 0; i < deco(24); i++) {
      const x = -30 + (r() - 0.5) * 26, z = 30 + (r() - 0.5) * 24
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 2 + r() * 2, 5), reedMat)
      reed.position.set(x, this.floorHeight(x, z) + 1.4, z)
      reed.rotation.z = (r() - 0.5) * 0.25
      this.scene.add(reed)
    }

    // Corazón de la Luna
    this.addHeartAltar(28, 30)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      this.addRock(28 + Math.cos(a) * 12, 30 + Math.sin(a) * 12, 1.2 + r() * 1.2, r)
    }
  }

  buildAmbientParticles() {
    const n = Math.round(this.q.particles * (this.software ? 0.45 : 1))
    const arr = new Float32Array(n * 3)
    const r = seeded(99)
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (r() - 0.5) * WORLD_RADIUS * 1.7
      arr[i * 3 + 1] = -4.2 + r() * 4.3
      arr[i * 3 + 2] = (r() - 0.5) * WORLD_RADIUS * 1.7
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    const mat = new THREE.PointsMaterial({ color: 0x9ce9ff, size: 0.16, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })
    this.motes = new THREE.Points(geo, mat)
    this.scene.add(this.motes)
  }

  zoneAt(x, z) {
    let best = ZONES[0], bestD = Infinity
    for (const z0 of ZONES) {
      const d = Math.hypot(x - z0.x, z - z0.z)
      if (d < bestD) { bestD = d; best = z0 }
    }
    return best
  }

  update(dt) {
    this.elapsed += dt
    // Ciclo lento: noche → amanecer → día → atardecer → noche (~4 min)
    this.timeOfDay = (this.timeOfDay + dt / 240) % 1
    const t = this.timeOfDay
    const daylight = Math.max(0, Math.sin((t - 0.22) * Math.PI * 2)) * 0.85
    const dusk = Math.max(0, 1 - Math.abs(t - 0.72) * 8) * 0.45
    const nightCol = new THREE.Color(0x040a1c)
    const dayCol = new THREE.Color(0x1a4d78)
    this.skyMat.uniforms.uTop.value.copy(nightCol).lerp(dayCol, daylight)
    this.skyMat.uniforms.uBottom.value.setHex(0x16314a).lerp(new THREE.Color(0x4e89a8), daylight).lerp(new THREE.Color(0x8a4c4a), dusk)
    this.moonLight.intensity = 0.85 + daylight * 1.3
    this.moonLight.color.setHex(0xcfe4ff).lerp(new THREE.Color(0xfff0d0), daylight + dusk * 0.5)
    this.hemi.intensity = 0.65 + daylight * 0.7
    this.fill.intensity = 0.7 + dusk * 0.6
    this.scene.fog.color.setHex(0x091a2b).lerp(new THREE.Color(0x17445c), daylight * 0.55)
    this.waterMat.uniforms.uTime.value = this.elapsed
    this.waterMat.uniforms.uTint.value.setHex(0x2a6a88).lerp(new THREE.Color(0x3b95ad), daylight * 0.5)
    if (this.heartOrb) {
      this.heartOrb.rotation.y += dt * 0.4
      this.heartOrb.position.y += Math.sin(this.elapsed * 1.6) * dt * 0.18
    }
    const pos = this.motes.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + dt * (0.12 + (i % 5) * 0.03)
      if (y > 0.1) y = -4.2
      pos.setY(i, y)
    }
    pos.needsUpdate = true
  }

  render(cameraOverride) {
    this.renderer.render(this.scene, cameraOverride || this.camera)
  }
}
