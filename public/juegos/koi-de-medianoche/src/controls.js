// Controles 3D: teclado + ratón en PC, joystick virtual + botones en móvil.
// Cámara de seguimiento detrás y ligeramente por encima, con inercia suave.

import * as THREE from 'three'

export class Controls {
  constructor(canvas, settings, callbacks = {}) {
    this.canvas = canvas
    this.settings = settings
    this.callbacks = callbacks
    this.keys = new Set()
    this.joy = { x: 0, y: 0, active: false }
    this.touchUp = false
    this.touchDown = false
    this.touchBoost = false
    this.yaw = 0
    this.pitch = 0.46
    this.distance = 9.5
    this.enabled = false
    this.camPos = new THREE.Vector3(0, 6, 12)
    this.camTarget = new THREE.Vector3()
    this.dragging = false
    this.lastPointer = { x: 0, y: 0 }
    this.bind()
  }

  bind() {
    window.addEventListener('keydown', (e) => {
      if (!this.enabled) return
      const k = e.key.toLowerCase()
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault()
      this.keys.add(k)
      if (k === 'escape' || k === 'p') this.callbacks.onPause?.()
      if (k === 'm') this.callbacks.onMute?.()
      if (k === 'i') this.callbacks.onInventory?.()
      if (k === 'tab') { e.preventDefault(); this.callbacks.onMap?.() }
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()))
    window.addEventListener('blur', () => this.keys.clear())

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.enabled || e.pointerType === 'touch') return
      this.dragging = true
      this.lastPointer = { x: e.clientX, y: e.clientY }
    })
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging || !this.enabled) return
      const dx = e.clientX - this.lastPointer.x
      const dy = e.clientY - this.lastPointer.y
      this.lastPointer = { x: e.clientX, y: e.clientY }
      const s = 0.005 * (this.settings.sensitivity || 1)
      this.yaw -= dx * s
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * s, 0.18, 1.15)
    })
    window.addEventListener('pointerup', () => { this.dragging = false })
    this.canvas.addEventListener('wheel', (e) => {
      if (!this.enabled) return
      e.preventDefault()
      this.distance = THREE.MathUtils.clamp(this.distance + Math.sign(e.deltaY) * 0.8, 6, 16)
    }, { passive: false })
  }

  /** Conecta el joystick y los botones táctiles generados por la UI. */
  bindTouch(root) {
    const pad = root.querySelector('#joy-pad')
    const knob = root.querySelector('#joy-knob')
    if (!pad || !knob) return
    let activeId = null
    const move = (e) => {
      const r = pad.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      let dx = e.clientX - cx
      let dy = e.clientY - cy
      const max = r.width * 0.38
      const d = Math.hypot(dx, dy)
      if (d > max) { dx = dx / d * max; dy = dy / d * max }
      knob.style.transform = `translate(${dx}px, ${dy}px)`
      this.joy.x = dx / max
      this.joy.y = dy / max
    }
    pad.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return
      activeId = e.pointerId
      try { pad.setPointerCapture(e.pointerId) } catch { /* evento sintético */ }
      this.joy.active = true
      move(e)
    })
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === activeId) move(e) })
    const end = (e) => {
      if (e.pointerId !== activeId) return
      activeId = null
      this.joy.active = false
      this.joy.x = 0
      this.joy.y = 0
      knob.style.transform = 'translate(0px, 0px)'
    }
    pad.addEventListener('pointerup', end)
    pad.addEventListener('pointercancel', end)

    const hold = (id, set) => {
      const el = root.querySelector(id)
      if (!el) return
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); set(true) })
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => set(false))
    }
    hold('#btn-up', (v) => { this.touchUp = v })
    hold('#btn-down', (v) => { this.touchDown = v })
    hold('#btn-boost', (v) => { this.touchBoost = v })
    const cam = root.querySelector('#btn-cam')
    cam?.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      this.yaw += Math.PI / 4
    })
  }

  /** Devuelve vector de intención de movimiento en espacio mundo. */
  input() {
    const k = this.keys
    let ix = 0, iz = 0, iy = 0
    if (k.has('w') || k.has('arrowup')) iz -= 1
    if (k.has('s') || k.has('arrowdown')) iz += 1
    if (k.has('a') || k.has('arrowleft')) ix -= 1
    if (k.has('d') || k.has('arrowright')) ix += 1
    ix += this.joy.x
    iz += this.joy.y
    if (k.has(' ') || this.touchUp) iy += 1
    if (k.has('c') || k.has('control') || this.touchDown) iy -= 1
    const boost = k.has('shift') || this.touchBoost
    const len = Math.hypot(ix, iz)
    if (len > 1) { ix /= len; iz /= len }

    // Rotar intención según el yaw de la cámara
    const cos = Math.cos(this.yaw), sin = Math.sin(this.yaw)
    const wx = ix * cos + iz * sin
    const wz = -ix * sin + iz * cos
    return { x: wx, y: THREE.MathUtils.clamp(iy, -1, 1), z: wz, boost }
  }

  updateCamera(dt, targetPos, smooth = true) {
    const offset = new THREE.Vector3(
      Math.sin(this.yaw) * Math.cos(this.pitch) * this.distance,
      Math.sin(this.pitch) * this.distance + 1.2,
      Math.cos(this.yaw) * Math.cos(this.pitch) * this.distance
    )
    const desired = targetPos.clone().add(offset)
    const desiredTarget = targetPos.clone().add(new THREE.Vector3(0, 0.4, -1.2))
    if (!smooth || this.settings.reducedMotion) {
      this.camPos.copy(desired)
      this.camTarget.copy(desiredTarget)
    } else {
      const a = 1 - Math.exp(-dt * 3.4)
      this.camPos.lerp(desired, a)
      this.camTarget.lerp(desiredTarget, 1 - Math.exp(-dt * 5))
    }
    // Nunca sumergir la cámara bajo el lecho del estanque
    this.camPos.y = Math.max(1.4, this.camPos.y)
    return { position: this.camPos, target: this.camTarget }
  }
}
