// Interfaz: pantalla inicial, HUD, diálogos, inventario, mapa, personalización,
// ajustes, créditos, pausa y controles táctiles adaptativos.

import { MISSIONS, SKINS, ACCESSORIES, ITEMS, ACHIEVEMENTS, ZONES } from './config.js'
import { buyCustomization } from './save.js'

export class UI {
  constructor(root, save, cb) {
    this.root = root
    this.save = save
    this.cb = cb
    this.dialogQueue = []
    this.dialogDone = null
    this.toastTimer = null
    this.bannerTimer = null
    this.build()
  }

  build() {
    this.root.innerHTML = `
      <div id="hud" class="hud hidden">
        <div class="hud-top">
          <div class="card mission-card">
            <div class="k" id="hud-chapter">CAPÍTULO 1</div>
            <h3 id="hud-title">Los Faroles Perdidos</h3>
            <div id="hud-objectives"></div>
          </div>
          <div class="hud-right">
            <div class="card stats">
              <span><b id="hud-score">0</b> pts</span>
              <span>◈ <b id="hud-coins">0</b></span>
              <span class="pets" id="hud-pets"></span>
            </div>
            <div class="hud-actions">
              <button class="iconbtn" id="i-inv" title="Inventario (I)">🎒</button>
              <button class="iconbtn" id="i-map" title="Mapa (Tab)">🧭</button>
              <button class="iconbtn" id="i-mute" title="Sonido (M)">🔊</button>
              <button class="iconbtn" id="i-pause" title="Pausa (Esc)">⏸</button>
            </div>
          </div>
        </div>
        <div class="compass" id="hud-zone">Estanque de la Luna</div>
        <div class="hint hidden" id="hud-hint"></div>
        <div class="toast hidden" id="hud-toast"></div>
      </div>
      <div id="touch" class="touch hidden">
        <div id="joy-pad"><div id="joy-knob"></div></div>
        <div class="touch-btns">
          <button class="tbtn" id="btn-up">SUBIR</button>
          <button class="tbtn boost" id="btn-boost">IMPULSO</button>
          <button class="tbtn" id="btn-down">BAJAR</button>
          <button class="tbtn" id="btn-cam">CÁMARA</button>
        </div>
        <button class="interact-btn" id="btn-interact">INTERACTUAR</button>
      </div>
      <div id="title" class="screen"></div>
      <div id="modal" class="modal hidden"></div>
      <div id="dialog" class="dialog hidden"></div>
      <div id="banner" class="banner hidden"></div>
    `
    const $ = (id) => this.root.querySelector(id)
    $('#i-inv').onclick = () => this.cb.onInventory?.()
    $('#i-map').onclick = () => this.cb.onMap?.()
    $('#i-mute').onclick = () => this.cb.onMute?.()
    $('#i-pause').onclick = () => this.cb.onPause?.()
    $('#btn-interact').onclick = () => this.cb.onInteract?.()
    this.el = { hud: $('#hud'), touch: $('#touch'), title: $('#title'), modal: $('#modal'), dialog: $('#dialog'), banner: $('#banner') }
    this.el.dialog.addEventListener('click', () => this.nextDialog())
  }

  showTitle() {
    const hasProgress = this.save.missionIndex > 0 || this.save.lanterns > 0
    this.el.title.classList.remove('hidden')
    this.el.hud.classList.add('hidden')
    this.el.touch.classList.add('hidden')
    this.el.title.innerHTML = `
      <div class="brand">
        <div class="eyebrow">Un juego de estanque</div>
        <h1>Koi de<br>MEDIANOCHE</h1>
        <div class="sub">El Despertar del Jardín de la Luna</div>
        <div class="tagline">La luna tiembla en el agua · Tú eres la única luz que nada</div>
      </div>
      <div class="menu">
        ${hasProgress ? '<button class="btn" data-act="continue">Continuar</button>' : ''}
        <button class="btn ${hasProgress ? 'ghost' : ''}" data-act="new">Nueva partida</button>
        <button class="btn ghost" data-act="space">✦ Expedición Estelar</button>
        <button class="btn ghost" data-act="chapters">Selección de capítulo</button>
        <button class="btn ghost" data-act="customize">Personalización</button>
        <button class="btn ghost" data-act="settings">Configuración</button>
        <button class="btn ghost" data-act="credits">Créditos</button>
      </div>
      <p class="menu-note">PC: WASD / flechas · Espacio subir · C bajar · Shift impulso · E interactuar · ratón para la cámara.<br>Móvil: joystick virtual y botones táctiles. Funciona sin conexión.</p>
    `
    this.el.title.querySelectorAll('[data-act]').forEach((b) => {
      b.onclick = () => this.cb.onMenu?.(b.dataset.act)
    })
  }

  hideTitle() {
    this.el.title.classList.add('hidden')
    this.el.hud.classList.remove('hidden')
    const coarse = window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window
    if (coarse) this.el.touch.classList.remove('hidden')
  }

  setMuted(m) {
    const b = this.root.querySelector('#i-mute')
    if (b) b.textContent = m ? '🔇' : '🔊'
  }

  updateHUD(missions, zone, shield) {
    const m = missions.current
    const $ = (s) => this.root.querySelector(s)
    $('#hud-chapter').textContent = m ? `CAPÍTULO ${m.chapter} DE ${MISSIONS.length}` : 'CAMPAÑA COMPLETADA'
    $('#hud-title').textContent = m ? m.title : 'El Jardín ha Despertado'
    $('#hud-objectives').innerHTML = missions.objectives().map((o) =>
      `<div class="obj ${o.done ? 'done' : ''}">${o.done ? '✦' : '○'} ${o.text}</div>`).join('')
    $('#hud-score').textContent = this.save.score.toLocaleString('es-MX')
    $('#hud-coins').textContent = this.save.coins
    $('#hud-pets').innerHTML = '🪷'.repeat(Math.max(0, Math.min(5, this.save.pets))) +
      (shield > 0 ? '<span title="Escudo">🛡</span>' : '')
    $('#hud-zone').textContent = `${zone.name}${shield > 0 ? ' · ESCUDO ACTIVO' : ''}`
  }

  setHint(text) {
    const el = this.root.querySelector('#hud-hint')
    if (!text) { el.classList.add('hidden'); return }
    el.textContent = text
    el.classList.remove('hidden')
  }

  toast(msg) {
    const el = this.root.querySelector('#hud-toast')
    el.textContent = msg
    el.classList.remove('hidden')
    clearTimeout(this.toastTimer)
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), 3200)
  }

  banner(eyebrow, title, sub) {
    const el = this.el.banner
    el.innerHTML = `<div><div class="eyebrow">${eyebrow || ''}</div><h2>${title}</h2><p>${sub || ''}</p></div>`
    el.classList.remove('hidden')
    el.style.opacity = '1'
    clearTimeout(this.bannerTimer)
    this.bannerTimer = setTimeout(() => {
      el.style.opacity = '0'
      setTimeout(() => el.classList.add('hidden'), 1100)
    }, 2600)
  }

  dialog(lines, onDone) {
    if (!lines || !lines.length) { onDone?.(); return }
    this.dialogQueue = [...lines]
    this.dialogDone = onDone
    this.el.hud.classList.add('hidden')
    this.el.touch.classList.add('hidden')
    this.nextDialog()
  }

  nextDialog() {
    const line = this.dialogQueue.shift()
    if (!line) {
      this.el.dialog.classList.add('hidden')
      this.el.hud.classList.remove('hidden')
      if (window.matchMedia?.('(pointer: coarse)').matches) this.el.touch.classList.remove('hidden')
      const done = this.dialogDone
      this.dialogDone = null
      done?.()
      return
    }
    this.el.dialog.classList.remove('hidden')
    this.el.dialog.innerHTML = `<div class="who">${line[0]}</div><p>${line[1]}</p><div class="next">Toca o pulsa para continuar ▸</div>`
  }

  openModal(name, extra = {}) {
    const s = this.save
    const M = this.el.modal
    let body = ''
    if (name === 'chapters') {
      body = `<h2>Selección de capítulo</h2>` + MISSIONS.map((m, i) => {
        const locked = i > s.missionIndex
        const done = s.completedMissions.includes(m.id)
        return `<div class="row"><span>${done ? '✦' : locked ? '🔒' : '○'} · Capítulo ${m.chapter}: <b>${m.title}</b></span>
          <button class="btn small ghost" data-ch="${i}" ${locked ? 'disabled' : ''}>Jugar</button></div>`
      }).join('')
    } else if (name === 'customize') {
      body = `<h2>Personalización</h2>
        <p style="font-size:.82rem;color:#cfe2f2">Monedas disponibles: <b style="color:var(--gold)">${s.coins}</b> ◈</p>
        <div style="font-size:.75rem;letter-spacing:.16em;color:var(--cyan);margin-top:10px">VARIEDAD</div>
        <div class="chips">${Object.entries(SKINS).map(([k, v]) => {
          const owned = s.unlockedSkins.includes(k)
          return `<button class="chip ${s.skin === k ? 'active' : ''} ${owned ? '' : 'locked'}" data-skin="${k}">${v.name}${owned ? '' : ` · ${v.price}◈`}</button>`
        }).join('')}</div>
        <div style="font-size:.75rem;letter-spacing:.16em;color:var(--cyan)">ACCESORIO</div>
        <div class="chips">${Object.entries(ACCESSORIES).map(([k, v]) => {
          const owned = s.unlockedAccessories.includes(k)
          return `<button class="chip ${s.accessory === k ? 'active' : ''} ${owned ? '' : 'locked'}" data-acc="${k}">${v.name}${owned ? '' : ` · ${v.price}◈`}</button>`
        }).join('')}</div>
        <label>Tamaño: <span id="size-val">${s.size.toFixed(2)}×</span><input type="range" id="c-size" min="0.8" max="1.35" step="0.05" value="${s.size}"></label>
        <div class="row"><span>Brillo luminoso</span><button class="btn small ghost" data-glow="1">${s.glow ? 'ACTIVADO' : 'DESACTIVADO'}</button></div>`
    } else if (name === 'settings') {
      body = `<h2>Configuración</h2>
        <label>Volumen: <span id="vol-val">${Math.round(s.settings.volume * 100)}%</span><input type="range" id="s-vol" min="0" max="1" step="0.05" value="${s.settings.volume}"></label>
        <div class="row"><span>Silenciar</span><button class="btn small ghost" data-mute="1">${s.settings.muted ? 'SÍ' : 'NO'}</button></div>
        <div style="font-size:.75rem;letter-spacing:.16em;color:var(--cyan);margin-top:12px">CALIDAD GRÁFICA</div>
        <div class="chips">${['low', 'medium', 'high'].map((q) => `<button class="chip ${s.settings.quality === q ? 'active' : ''}" data-q="${q}">${q.toUpperCase()}</button>`).join('')}</div>
        <label>Sensibilidad de cámara: <span id="sens-val">${s.settings.sensitivity.toFixed(1)}×</span><input type="range" id="s-sens" min="0.5" max="2" step="0.1" value="${s.settings.sensitivity}"></label>
        <div class="row"><span>Movimiento reducido</span><button class="btn small ghost" data-rm="1">${s.settings.reducedMotion ? 'SÍ' : 'NO'}</button></div>`
    } else if (name === 'inventory') {
      const inv = s.inventory.map((k) => `<div class="row"><span><b>${ITEMS[k]?.name || k}</b><br><small style="color:#9fb6c9">${ITEMS[k]?.desc || ''}</small></span></div>`).join('') || '<p style="color:#9fb6c9">Aún no has encontrado objetos.</p>'
      body = `<h2>Inventario y logros</h2>${inv}
        <div style="font-size:.75rem;letter-spacing:.16em;color:var(--cyan);margin-top:14px">LOGROS (${s.achievements.length}/${Object.keys(ACHIEVEMENTS).length})</div>
        <div class="chips">${Object.entries(ACHIEVEMENTS).map(([id, label]) => `<span class="chip ${s.achievements.includes(id) ? 'active' : 'locked'}">${s.achievements.includes(id) ? '✦' : '○'} ${label}</span>`).join('')}</div>`
    } else if (name === 'map') {
      body = `<h2>Mapa del Jardín</h2><canvas id="map-canvas" width="440" height="340" style="width:100%;border-radius:12px;background:#081729;border:1px solid var(--border)"></canvas>
        <p style="font-size:.78rem;color:#9fb6c9">Tu posición: <span id="map-pos"></span></p>`
    } else if (name === 'credits') {
      body = `<h2>Créditos</h2><p style="font-size:.88rem;line-height:1.7">Koi de Medianoche: El Despertar del Jardín de la Luna<br>
        Diseño, código, arte procedural y audio sintetizado para XGamingUniverse111.<br>
        Motor 3D: Three.js / WebGL. Sin recursos de terceros ni música comercial.<br>
        Versión Remaster 3D · conserva el juego arcade original de 2026.</p>`
    } else if (name === 'pause') {
      body = `<h2>Pausa</h2>
        <div class="sheet-actions" style="justify-content:center;flex-direction:column">
          <button class="btn" data-act="resume">Continuar</button>
          <button class="btn ghost" data-act="customize">Personalización</button>
          <button class="btn ghost" data-act="settings">Configuración</button>
          <button class="btn ghost" data-act="title">Volver al inicio</button>
        </div>`
    } else if (name === 'finale') {
      body = `<h2>El Jardín Despierta</h2>
        <p style="font-size:.95rem;line-height:1.7">Los faroles vuelven a arder sobre el agua. La Sombra se disuelve en luz y los alevines nadan sin miedo.
        Recuerdas ahora: no viniste de otro lugar. Eres la luz que el Jardín de la Luna creó para no olvidarse a sí mismo.</p>
        <div class="row"><span>Puntuación final</span><b>${s.score.toLocaleString('es-MX')}</b></div>
        <div class="row"><span>Recuerdos encontrados</span><b>${s.memories.length}/6</b></div>
        <div class="row"><span>Logros</span><b>${s.achievements.length}/${Object.keys(ACHIEVEMENTS).length}</b></div>
        <div class="sheet-actions"><button class="btn" data-act="title">Volver al inicio</button></div>`
    }
    M.innerHTML = `<div class="sheet">${body}<div class="sheet-actions">
      <button class="btn small ghost" data-close="1">Cerrar</button></div></div>`
    M.classList.remove('hidden')
    M.onclick = (e) => { if (e.target === M) this.closeModal() }
    M.querySelector('[data-close]').onclick = () => this.closeModal()

    M.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => {
      if (b.dataset.act === 'resume' || b.dataset.act === 'title') this.closeModal()
      this.cb.onMenu?.(b.dataset.act)
    })
    M.querySelectorAll('[data-ch]').forEach((b) => b.onclick = () => { this.closeModal(); this.cb.onChapter?.(Number(b.dataset.ch)) })
    M.querySelectorAll('[data-skin]').forEach((b) => b.onclick = () => {
      const res = buyCustomization(s, 'skin', b.dataset.skin)
      if (!res.ok) this.toast(res.error); else { this.cb.onCustomize?.(); this.openModal('customize') }
    })
    M.querySelectorAll('[data-acc]').forEach((b) => b.onclick = () => {
      const res = buyCustomization(s, 'accessory', b.dataset.acc)
      if (!res.ok) this.toast(res.error); else { this.cb.onCustomize?.(); this.openModal('customize') }
    })
    const size = M.querySelector('#c-size')
    size?.addEventListener('input', () => { s.size = Number(size.value); M.querySelector('#size-val').textContent = `${s.size.toFixed(2)}×`; this.cb.onCustomize?.() })
    M.querySelector('[data-glow]')?.addEventListener('click', () => { s.glow = !s.glow; this.cb.onCustomize?.(); this.openModal('customize') })
    const vol = M.querySelector('#s-vol')
    vol?.addEventListener('input', () => { s.settings.volume = Number(vol.value); M.querySelector('#vol-val').textContent = `${Math.round(vol.value * 100)}%`; this.cb.onSettings?.() })
    const sens = M.querySelector('#s-sens')
    sens?.addEventListener('input', () => { s.settings.sensitivity = Number(sens.value); M.querySelector('#sens-val').textContent = `${sens.value.toFixed(1)}×`; this.cb.onSettings?.() })
    M.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => { this.cb.onQuality?.(b.dataset.q); this.openModal('settings') })
    M.querySelector('[data-mute]')?.addEventListener('click', () => { s.settings.muted = !s.settings.muted; this.cb.onSettings?.(); this.openModal('settings') })
    M.querySelector('[data-rm]')?.addEventListener('click', () => { s.settings.reducedMotion = !s.settings.reducedMotion; this.cb.onSettings?.(); this.openModal('settings') })

    if (name === 'map') this.cb.onMapDraw?.(extra)
  }

  closeModal() {
    this.el.modal.classList.add('hidden')
    this.cb.onModalClosed?.()
  }

  get modalOpen() {
    return !this.el.modal.classList.contains('hidden')
  }

  drawMap(playerPos) {
    const cv = this.root.querySelector('#map-canvas')
    if (!cv) return
    const g = cv.getContext('2d')
    const W = cv.width, H = cv.height
    g.fillStyle = '#081729'; g.fillRect(0, 0, W, H)
    const map = (x, z) => [W / 2 + x * 2.65, H / 2 + z * 2.65]
    for (const z of ZONES) {
      const [cx, cy] = map(z.x, z.z)
      g.fillStyle = 'rgba(143,233,255,.10)'
      g.strokeStyle = 'rgba(143,233,255,.4)'
      g.beginPath(); g.arc(cx, cy, z.radius * 2.65, 0, Math.PI * 2); g.fill(); g.stroke()
      g.fillStyle = '#ffd58a'; g.font = '11px sans-serif'; g.textAlign = 'center'
      g.fillText(z.name, cx, cy - z.radius * 2.65 - 6)
    }
    const [px, py] = map(playerPos.x, playerPos.z)
    g.fillStyle = '#ffb45c'
    g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#fff3dc'; g.lineWidth = 2; g.stroke()
    const posEl = this.root.querySelector('#map-pos')
    if (posEl) posEl.textContent = `${Math.round(playerPos.x)}, ${Math.round(playerPos.z)}`
  }
}
