// Alternativa real de renderizado 2D (Canvas) cuando WebGL no está disponible.
// Juego espacial jugable: nave, faroles estelares, asteroides y ondas; sin Three.js.

export function startSpaceFallback2D(root, audio) {
  const cv = document.createElement('canvas')
  cv.id = 'game'
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block'
  root.innerHTML = ''
  root.appendChild(cv)
  const g = cv.getContext('2d')
  const keys = new Set()
  let W = 0, H = 0
  const resize = () => { W = cv.width = innerWidth; H = cv.height = innerHeight }
  resize(); window.addEventListener('resize', resize)
  window.addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()))
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))

  const stars = Array.from({ length: 260 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: 0.4 + Math.random() * 2, v: 0.01 + Math.random() * 0.05, c: ['#fff3dc', '#8fe9ff', '#ffd58a', '#c9b3ff'][i % 4] }))
  const ship = { x: 0, y: 0, vx: 0, vy: 0, energy: 3, shield: 0, score: 0, lanterns: 0 }
  const lanterns = Array.from({ length: 6 }, () => ({ x: (Math.random() - 0.5) * 600, y: (Math.random() - 0.5) * 400, active: true }))
  const rocks = Array.from({ length: 14 }, () => ({ x: (Math.random() - 0.5) * 700, y: (Math.random() - 0.5) * 460, r: 10 + Math.random() * 22 }))
  let last = performance.now(), t = 0
  audio?.unlock?.()

  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt
    const ax = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0)
    const ay = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0)
    const boost = keys.has('shift') ? 1.7 : 1
    ship.vx = (ship.vx + ax * 700 * boost * dt) * Math.exp(-dt * 2)
    ship.vy = (ship.vy + ay * 700 * boost * dt) * Math.exp(-dt * 2)
    ship.x += ship.vx * dt; ship.y += ship.vy * dt
    for (const l of lanterns) {
      if (!l.active) continue
      if (Math.hypot(ship.x - l.x, ship.y - l.y) < 24) {
        l.active = false; ship.lanterns++; ship.score += 20
        audio?.sfx?.('collect', ship.lanterns % 9)
        setTimeout(() => { l.x = ship.x + (Math.random() - 0.5) * 500; l.y = ship.y + (Math.random() - 0.5) * 400; l.active = true }, 12000)
      }
    }
    for (const r of rocks) {
      if (ship.shield <= 0 && Math.hypot(ship.x - r.x, ship.y - r.y) < r.r + 12) {
        ship.energy = Math.max(0, ship.energy - 1); ship.shield = 2
        ship.vx *= -0.5; ship.vy *= -0.5
        audio?.sfx?.('hit')
        if (ship.energy === 0) { ship.energy = 3; ship.x = 0; ship.y = 0; ship.score = Math.max(0, ship.score - 50) }
      }
    }
    if (ship.shield > 0) ship.shield -= dt

    g.fillStyle = '#040b1d'; g.fillRect(0, 0, W, H)
    for (const s of stars) {
      s.y += s.v * dt
      if (s.y > 1) { s.y = 0; s.x = Math.random() }
      g.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t + s.x * 10))
      g.fillStyle = s.c; g.beginPath(); g.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2); g.fill()
    }
    g.globalAlpha = 1
    const cx = W / 2 - ship.x, cy = H / 2 - ship.y
    for (const r of rocks) {
      g.fillStyle = '#7a8698'; g.beginPath(); g.arc(cx + r.x, cy + r.y, r.r, 0, Math.PI * 2); g.fill()
    }
    for (const l of lanterns) {
      if (!l.active) continue
      g.fillStyle = '#ffd58a'; g.shadowColor = '#ffb45c'; g.shadowBlur = 18
      g.beginPath(); g.arc(cx + l.x, cy + l.y, 9, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0
    }
    // Nave koi 2D
    g.save(); g.translate(W / 2, H / 2)
    g.rotate(Math.atan2(ship.vy, ship.vx) + Math.PI / 2)
    g.fillStyle = '#fff0dc'; g.beginPath(); g.ellipse(0, 0, 12, 26, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = ship.shield > 0 ? '#8fe9ff' : '#ffb45c'
    g.beginPath(); g.moveTo(-11, 14); g.lineTo(11, 14); g.lineTo(0, 38); g.closePath(); g.fill()
    g.restore()
    g.fillStyle = '#fff3dc'; g.font = '14px system-ui'
    g.fillText(`MODO 2D (sin WebGL) · ${ship.score} pts · Faroles ${ship.lanterns}/6 · Energía ${'🪷'.repeat(ship.energy)}`, 16, 28)
    g.fillStyle = '#9fb6c9'; g.font = '12px system-ui'
    g.fillText('WASD/flechas mover · Shift impulso', 16, 48)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
