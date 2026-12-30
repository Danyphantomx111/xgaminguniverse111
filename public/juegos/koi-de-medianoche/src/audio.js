// Audio procedural con WebAudio: escala pentatónica de Re mayor, agua y campanillas.
// Sin archivos externos ni música comercial.

const PENTA = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880]

export class AudioEngine {
  constructor(settings) {
    this.ctx = null
    this.master = null
    this.ambientGain = null
    this.volume = settings.volume ?? 0.7
    this.muted = Boolean(settings.muted)
    this.ambientNodes = []
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    try {
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.muted ? 0 : this.volume
      this.master.connect(this.ctx.destination)
      this.startAmbient()
    } catch {
      this.ctx = null
    }
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0))
    this.apply()
  }

  setMuted(m) {
    this.muted = Boolean(m)
    this.apply()
  }

  apply() {
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.05)
  }

  startAmbient() {
    if (!this.ctx) return
    const c = this.ctx
    const amb = c.createGain()
    amb.gain.value = 0.12
    amb.connect(this.master)
    this.ambientGain = amb

    // Zumbido suave de agua profunda
    for (const [freq, gain] of [[110, 0.18], [164.81, 0.1], [220, 0.05]]) {
      const osc = c.createOscillator()
      const g = c.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      g.gain.value = gain
      osc.connect(g).connect(amb)
      osc.start()
      this.ambientNodes.push(osc)
    }
    // Ruido de agua filtrado
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.35
    const noise = c.createBufferSource()
    noise.buffer = buf
    noise.loop = true
    const filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 480
    const ng = c.createGain()
    ng.gain.value = 0.11
    noise.connect(filter).connect(ng).connect(amb)
    noise.start()
    this.ambientNodes.push(noise)
  }

  setAmbientMood(zoneId) {
    if (!this.ambientGain || !this.ctx) return
    const target = zoneId === 'bosque' || zoneId === 'corazon' ? 0.065 : 0.12
    this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.8)
  }

  note(freq, { dur = 0.5, type = 'sine', gain = 0.16, attack = 0.01, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return
    const c = this.ctx
    const t = c.currentTime + delay
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(gain, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(g).connect(this.master)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  sfx(name, arg = 0) {
    if (!this.ctx || this.muted) return
    switch (name) {
      case 'collect': {
        const f = PENTA[Math.min(PENTA.length - 1, Math.max(0, arg))]
        this.note(f, { dur: 0.55, gain: 0.18 })
        this.note(f * 2, { dur: 0.35, gain: 0.07, delay: 0.04 })
        break
      }
      case 'pearl':
        [440, 587.33, 739.99, 880].forEach((f, i) => this.note(f, { dur: 0.6, gain: 0.13, delay: i * 0.07 }))
        break
      case 'hit':
        this.note(150, { type: 'triangle', dur: 0.35, gain: 0.22 })
        this.note(110, { type: 'sawtooth', dur: 0.25, gain: 0.08, delay: 0.04 })
        break
      case 'bubble':
        this.note(520 + Math.random() * 260, { dur: 0.12, gain: 0.045, type: 'sine' })
        break
      case 'mission':
        [293.66, 369.99, 440, 587.33, 739.99].forEach((f, i) => this.note(f, { dur: 0.8, gain: 0.16, delay: i * 0.11 }))
        break
      case 'discover':
        [369.99, 493.88, 659.25, 880].forEach((f, i) => this.note(f, { dur: 0.9, gain: 0.14, delay: i * 0.09 }))
        break
      case 'ui':
        this.note(587.33, { dur: 0.14, gain: 0.09 })
        break
      case 'victory':
        [293.66, 369.99, 440, 587.33, 659.25, 880, 1174.66].forEach((f, i) => this.note(f, { dur: 1.4, gain: 0.17, delay: i * 0.16 }))
        break
      default:
        this.note(440, { dur: 0.2, gain: 0.08 })
    }
  }
}
