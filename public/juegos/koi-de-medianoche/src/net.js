import * as THREE from 'three'

// Arquitectura cliente de cooperación (2-4 jugadores).
// Desactivada por defecto: NO simula conexión ni muestra botones falsos.
// Para habilitarla se requiere un servidor Colyseus/WebSocket propio y ?coop=wss://...

export const COOP_STATUS = { DISABLED: 'disabled', CONNECTING: 'connecting', CONNECTED: 'connected', ERROR: 'error' }

export class CoopClient {
  constructor({ scene, makeRemoteKoi, onStatus, onSignal } = {}) {
    this.scene = scene
    this.makeRemoteKoi = makeRemoteKoi
    this.onStatus = onStatus
    this.onSignal = onSignal
    this.status = COOP_STATUS.DISABLED
    this.room = null
    this.id = null
    this.peers = new Map()
    this.signalRate = 0
    this.kickTimer = 0
  }

  /** Llamar solo si el usuario introduce explícitamente un servidor. */
  connect(url, roomCode, playerName) {
    if (!url || !/^wss?:\/\//.test(url)) {
      this.status = COOP_STATUS.ERROR
      this.onStatus?.('URL de servidor inválida', this.status)
      return false
    }
    this.disconnect()
    this.status = COOP_STATUS.CONNECTING
    this.onStatus?.('Conectando...', this.status)
    try {
      const ws = new WebSocket(`${url.replace(/\/$/, '')}?room=${encodeURIComponent(roomCode || 'luna')}&name=${encodeURIComponent(playerName || 'Koi')}`)
      this.ws = ws
      ws.onopen = () => {
        this.status = COOP_STATUS.CONNECTED
        this.onStatus?.(`Sala ${roomCode || 'luna'} · en línea`, this.status)
      }
      ws.onmessage = (ev) => {
        let msg
        try { msg = JSON.parse(ev.data) } catch { return }
        if (msg.type === 'welcome') this.id = msg.id
        else if (msg.type === 'state') this.applyState(msg)
        else if (msg.type === 'signal') this.onSignal?.(msg)
      }
      ws.onerror = () => {
        this.status = COOP_STATUS.ERROR
        this.onStatus?.('No se pudo conectar al servidor', this.status)
      }
      ws.onclose = () => {
        if (this.status !== COOP_STATUS.ERROR) this.onStatus?.('Desconectado', COOP_STATUS.DISABLED)
        this.status = COOP_STATUS.DISABLED
        this.clearPeers()
      }
      return true
    } catch {
      this.status = COOP_STATUS.ERROR
      this.onStatus?.('WebSocket no disponible', this.status)
      return false
    }
  }

  sendPose(pos, vel, yaw, missionId) {
    if (this.status !== COOP_STATUS.CONNECTED || !this.ws || this.ws.readyState !== 1) return
    this.kickTimer += 1
    if (this.kickTimer < 4) return // ~15 Hz a 60 fps
    this.kickTimer = 0
    this.ws.send(JSON.stringify({
      type: 'pose',
      p: [+pos.x.toFixed(2), +pos.y.toFixed(2), +pos.z.toFixed(2)],
      v: [+vel.x.toFixed(2), +vel.y.toFixed(2), +vel.z.toFixed(2)],
      yaw: +yaw.toFixed(2),
      mission: missionId,
    }))
  }

  sendSignal(kind) {
    if (this.status !== COOP_STATUS.CONNECTED || !this.ws) return
    this.ws.send(JSON.stringify({ type: 'signal', kind }))
  }

  applyState(msg) {
    const seen = new Set()
    for (const p of msg.players || []) {
      if (p.id === this.id) continue
      seen.add(p.id)
      let peer = this.peers.get(p.id)
      if (!peer) {
        const mesh = this.makeRemoteKoi?.(p.name || 'Koi') || null
        if (mesh && this.scene) this.scene.add(mesh)
        peer = { mesh, target: new THREE.Vector3(), yaw: 0 }
        this.peers.set(p.id, peer)
      }
      peer.target.set(p.p[0], p.p[1], p.p[2])
      peer.yaw = p.yaw || 0
    }
    for (const [id, peer] of this.peers) {
      if (!seen.has(id)) { peer.mesh?.parent?.remove(peer.mesh); this.peers.delete(id) }
    }
  }

  update(dt) {
    for (const peer of this.peers.values()) {
      if (!peer.mesh) continue
      peer.mesh.position.lerp(peer.target, Math.min(1, dt * 10))
      peer.mesh.rotation.y += (peer.yaw - peer.mesh.rotation.y) * Math.min(1, dt * 8)
    }
  }

  clearPeers() {
    for (const peer of this.peers.values()) peer.mesh?.parent?.remove(peer.mesh)
    this.peers.clear()
  }

  disconnect() {
    try { this.ws?.close() } catch { /* noop */ }
    this.ws = null
    this.clearPeers()
    this.status = COOP_STATUS.DISABLED
  }
}
