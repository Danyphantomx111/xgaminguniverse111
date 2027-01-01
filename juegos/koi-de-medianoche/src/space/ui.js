// Interfaz del modo espacial: menú de expedición, HUD de nave, objetivos,
// mapa estelar, avisos de fenómenos, pausa y final galáctico.

import { SECTORS, SPACE_OBJECTIVES } from './config.js'

export class SpaceUI {
  constructor(root, cb) {
    this.root = root
    this.cb = cb
    this.build()
  }

  build() {
    this.root.innerHTML = `
      <div id="s-hud" class="hud hidden">
        <div class="hud-top">
          <div class="card mission-card">
            <div class="k" id="s-sector-k">SECTOR 1 / 3</div>
            <h3 id="s-sector">Órbita de la Luna</h3>
            <div id="s-objectives"></div>
          </div>
          <div class="hud-right">
            <div class="card stats">
              <span><b id="s-score">0</b> pts</span>
              <span>⚡ <b id="s-energy">3</b></span>
              <span id="s-shield"></span>
            </div>
            <div class="hud-actions">
              <button class="iconbtn" id="s-map" title="Mapa estelar">🗺</button>
              <button class="iconbtn" id="s-mute" title="Sonido">🔊</button>
              <button class="iconbtn" id="s-pause" title="Pausa">⏸</button>
            </div>
          </div>
        </div>
        <div class="compass" id="s-compass">ARCA DEL KOI · EXPEDICIÓN ESTELAR</div>
        <div class="hint hidden" id="s-hint"></div>
        <div class="toast hidden" id="s-toast"></div>
      </div>
      <div id="s-touch" class="touch hidden">
        <div id="joy-pad"><div id="joy-knob"></div></div>
        <div class="touch-btns">
          <button class="tbtn" id="btn-up">SUBIR</button>
          <button class="tbtn boost" id="btn-boost">IMPULSO</button>
          <button class="tbtn" id="btn-down">BAJAR</button>
          <button class="tbtn" id="btn-cam">CÁMARA</button>
        </div>
        <button class="interact-btn" id="btn-interact">ACTIVAR</button>
      </div>
      <div id="s-title" class="screen"></div>
      <div id="s-modal" class="modal hidden"></div>
      <div id="s-banner" class="banner hidden"></div>
    `
    const $ = (s) => this.root.querySelector(s)
    $('#s-map').onclick = () => this.cb.onMap?.()
    $('#s-pause').onclick = () => this.cb.onPause?.()
    $('#s-mute').onclick = () => this.cb.onMute?.()
    $('#btn-interact').onclick = () => this.cb.onInteract?.()
    this.el = { hud: $('#s-hud'), touch: $('#s-touch'), title: $('#s-title'), modal: $('#s-modal'), banner: $('#s-banner') }
  }

  showTitle() {
    this.el.title.classList.remove('hidden')
    this.el.hud.classList.add('hidden')
    this.el.touch.classList.add('hidden')
    this.el.title.innerHTML = `
      <div class="brand">
        <div class="eyebrow">Expedición estelar</div>
        <h1>KOI<br>EN LAS ESTRELLAS</h1>
        <div class="sub">El Arca del Koi · Tres sectores, una galaxia por despertar</div>
        <div class="tagline">La luz del jardín ahora navega entre supernovas y nebulosas</div>
      </div>
      <div class="menu">
        <button class="btn" data-act="start">Iniciar expedición</button>
        <button class="btn ghost" data-act="controls">Controles</button>
        <button class="btn ghost" data-act="quality">Calidad gráfica</button>
        <button class="btn ghost" data-act="back">Volver al estanque</button>
      </div>
      <p class="menu-note">PC: WASD, Espacio/C, Shift, ratón, E activar. Móvil: joystick y botones. Sin conexión.</p>
    `
    this.el.title.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => this.cb.onMenu?.(b.dataset.act))
  }

  hideTitle() {
    this.el.title.classList.add('hidden')
    this.el.hud.classList.remove('hidden')
    if (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window) this.el.touch.classList.remove('hidden')
  }

  updateHUD(state) {
    const $ = (s) => this.root.querySelector(s)
    const sector = SECTORS.find((s) => s.id === state.sectorId) || SECTORS[0]
    $('#s-sector-k').textContent = `SECTOR ${SECTORS.indexOf(sector) + 1} / ${SECTORS.length}`
    $('#s-sector').textContent = sector.name
    $('#s-objectives').innerHTML = SPACE_OBJECTIVES.map((o) => {
      const v = state.objectives[o.id] || 0
      return `<div class="obj ${v >= o.target ? 'done' : ''}">${v >= o.target ? '✦' : '○'} ${o.text} (${Math.min(v, o.target)}/${o.target})</div>`
    }).join('')
    $('#s-score').textContent = state.score.toLocaleString('es-MX')
    $('#s-energy').textContent = state.energy
    $('#s-shield').textContent = state.shield > 0 ? '🛡 ESCUDO' : ''
    $('#s-compass').textContent = `ARCA DEL KOI · ${sector.wormhole.to.toUpperCase()} ◈ ${Math.round(state.wormholeDist)} u`
  }

  setHint(text) {
    const el = this.root.querySelector('#s-hint')
    if (!text) { el.classList.add('hidden'); return }
    el.textContent = text; el.classList.remove('hidden')
  }

  toast(msg) {
    const el = this.root.querySelector('#s-toast')
    el.textContent = msg; el.classList.remove('hidden')
    clearTimeout(this._t)
    this._t = setTimeout(() => el.classList.add('hidden'), 3200)
  }

  banner(eyebrow, title, sub) {
    const el = this.el.banner
    el.innerHTML = `<div><div class="eyebrow">${eyebrow || ''}</div><h2>${title}</h2><p>${sub || ''}</p></div>`
    el.classList.remove('hidden'); el.style.opacity = '1'
    clearTimeout(this._b)
    this._b = setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.classList.add('hidden'), 1000) }, 2300)
  }

  openModal(name, state) {
    const M = this.el.modal
    let body = ''
    if (name === 'controls') {
      body = `<h2>Controles del Arca</h2>
        <div class="row"><span>Nadar / navegar</span><b>WASD · flechas · joystick</b></div>
        <div class="row"><span>Ascender / descender</span><b>Espacio / C · SUBIR / BAJAR</b></div>
        <div class="row"><span>Impulso</span><b>Shift · IMPULSO</b></div>
        <div class="row"><span>Cámara</span><b>Arrastrar ratón · botón CÁMARA</b></div>
        <div class="row"><span>Activar altar / interactuar</span><b>E · ACTIVAR</b></div>
        <p style="font-size:.82rem;color:#cfe2f2">Atraviesa el anillo luminoso para saltar entre sectores. Esquiva asteroides y ondas de supernova; recoge faroles estelares y fragmentos de erupción.</p>`
    } else if (name === 'quality') {
      body = `<h2>Calidad gráfica</h2>
        <p style="font-size:.82rem;color:#cfe2f2">Detección automática de capacidades y resolución adaptativa.</p>
        <div class="chips">${['low', 'medium', 'high'].map((q) => `<button class="chip ${state.quality === q ? 'active' : ''}" data-q="${q}">${q.toUpperCase()}</button>`).join('')}</div>
        <div class="row"><span>Movimiento reducido</span><button class="btn small ghost" data-rm="1">${state.reducedMotion ? 'SÍ' : 'NO'}</button></div>`
    } else if (name === 'map') {
      body = `<h2>Mapa estelar</h2><canvas id="smap" width="440" height="300" style="width:100%;border-radius:12px;background:#060e22;border:1px solid var(--border)"></canvas>
        <div class="row"><span>Sector actual</span><b>${SECTORS.find((s) => s.id === state.sectorId)?.name}</b></div>`
    } else if (name === 'pause') {
      body = `<h2>Expedición en pausa</h2><div class="sheet-actions" style="flex-direction:column;justify-content:center">
        <button class="btn" data-act="resume">Continuar</button>
        <button class="btn ghost" data-act="quality">Calidad gráfica</button>
        <button class="btn ghost" data-act="back">Volver al estanque</button></div>`
    } else if (name === 'finale') {
      body = `<h2>La Galaxia Despierta</h2>
        <p style="font-size:.95rem;line-height:1.7">El Farol Galactic vuelve a arder. Supernovas, nebulosas y estrellas recuperan su ritmo, y el Arca del Koi guía la luz del jardín por el cosmos.</p>
        <div class="row"><span>Puntuación final</span><b>${state.score.toLocaleString('es-MX')}</b></div>
        <div class="row"><span>Sectores explorados</span><b>${state.visited.length}/3</b></div>
        <div class="sheet-actions"><button class="btn" data-act="back">Volver al estanque</button></div>`
    }
    M.innerHTML = `<div class="sheet">${body}<div class="sheet-actions"><button class="btn small ghost" data-close="1">Cerrar</button></div></div>`
    M.classList.remove('hidden')
    M.onclick = (e) => { if (e.target === M) this.closeModal() }
    M.querySelector('[data-close]').onclick = () => this.closeModal()
    M.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => { this.closeModal(); this.cb.onMenu?.(b.dataset.act) })
    M.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => { this.cb.onQuality?.(b.dataset.q); this.openModal('quality', state) })
    M.querySelector('[data-rm]')?.addEventListener('click', () => { this.cb.onReducedMotion?.(); this.openModal('quality', state) })
    if (name === 'map') this.cb.onMapDraw?.()
  }

  closeModal() { this.el.modal.classList.add('hidden'); this.cb.onModalClosed?.() }
  get modalOpen() { return !this.el.modal.classList.contains('hidden') }

  drawMap(state) {
    const cv = this.root.querySelector('#smap')
    if (!cv) return
    const g = cv.getContext('2d')
    g.fillStyle = '#060e22'; g.fillRect(0, 0, 440, 300)
    const pts = { orbita: [90, 210], nebulosa: [225, 95], corazon: [350, 205] }
    g.strokeStyle = 'rgba(143,233,255,.35)'; g.setLineDash([6, 6]); g.lineWidth = 2
    g.beginPath(); g.moveTo(...pts.orbita); g.lineTo(...pts.nebulosa); g.lineTo(...pts.corazon); g.stroke()
    g.setLineDash([])
    for (const s of SECTORS) {
      const [x, y] = pts[s.id]
      g.fillStyle = state.sectorId === s.id ? '#ffd58a' : '#8fe9ff'
      g.beginPath(); g.arc(x, y, state.sectorId === s.id ? 11 : 8, 0, Math.PI * 2); g.fill()
      g.fillStyle = '#fff3dc'; g.font = '11px sans-serif'; g.textAlign = 'center'
      g.fillText(s.name, x, y + 26)
    }
  }
}
