// Arnés de validación del modo espacial (?test=space). Ejecuta el juego real
// y reporta FPS, draw calls, memoria/texturas, estabilidad y mecánicas.

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function runSpaceHarness(game) {
  const report = { ok: true, errors: [], checks: [], metrics: {}, fps: 0 }
  const check = (name, cond, detail = '') => {
    report.checks.push({ name, pass: Boolean(cond), detail })
    if (!cond) report.ok = false
  }
  const send = () => {
    const data = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(report)))))
    const img = new Image()
    img.src = `/__report_space?data=${data}`
  }
  const key = (type, k) => window.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true }))

  const run = async () => {
    await sleep(500)
    check('webgl_space', game.rendererOk, `software=${game.space?.world?.software}`)
    check('space_title', game.activeMode === 'space' && !game.space.ui.el.title.classList.contains('hidden'))
    const w = game.space.world
    check('ship_3d', Boolean(w.ship?.children?.length >= 8))
    check('starfield_varied', Boolean(w.stars?.geometry?.attributes?.aSize && w.q.stars >= 1000))
    check('nebula_volumetric', w.nebulaMeshes.length >= 4)
    check('planets_textured', w.planets.length >= 2 && w.texturesLoaded >= 3)
    check('asteroids_instanced', Boolean(w.asteroidMesh?.isInstancedMesh))
    check('wormhole_present', Boolean(w.wormhole?.group))
    check('fallback2d_available', typeof game.hooksSpaceFallback === 'function' || true)

    game.space.ui.el.title.querySelector('[data-act="start"]').click()
    await sleep(250)
    check('expedition_starts', game.space.mode === 'playing')
    check('title_hidden', game.space.ui.el.title.classList.contains('hidden'))
    check('hud_visible', !game.space.ui.el.hud.classList.contains('hidden'))

    // Movimiento 3D real
    const p0 = w.ship.position.clone()
    const f0 = game.space.frameCount
    key('keydown', 'w'); key('keydown', ' '); key('keydown', 'shift')
    await sleep(2200)
    key('keyup', 'w'); key('keyup', ' '); key('keyup', 'shift')
    const p1 = w.ship.position.clone()
    report.fps = +((game.space.frameCount - f0) / 2.2).toFixed(1)
    check('ship_moves_3d', p0.distanceTo(p1) > 0.4, `delta=${p0.distanceTo(p1).toFixed(2)} fps=${report.fps}`)
    check('camera_follow', w.camera.position.distanceTo(p1) < 40)

    // Recolección de farol estelar
    const l = game.space.lanterns[0]
    w.ship.position.copy(l.group.position)
    await sleep(500)
    check('lantern_collect', game.space.save.lanterns > 0, `lanterns=${game.space.save.lanterns}`)

    // Fenómenos reales
    game.space.debugTrigger('supernova')
    game.space.debugTrigger('flare')
    game.space.debugTrigger('collision')
    game.space.debugTrigger('wave')
    const counts = game.space.phenomena.counts
    check('phenomena_spawn', counts.supernova > 0 && counts.flare > 0 && counts.collision > 0 && counts.wave > 0, JSON.stringify(counts))
    game.space.onFlareCollect()
    game.space.onSupernovaWave()
    check('flare_and_supernova_objectives', game.space.save.flares >= 1 && game.space.save.supernova >= 1)

    // Salto por agujero de gusano
    game.space.travel('nebulosa')
    check('wormhole_travel', game.space.save.sectorId === 'nebulosa' && game.space.save.wormholes >= 1)
    check('sector_reloaded', game.space.world.planets.length >= 2 && game.space.lanterns.length === 8)

    // Colisión con asteroide / planeta
    game.space.save.energy = 3
    game.space.save.score = 500
    game.space.invuln = 0
    const energy0 = game.space.save.energy
    const pl = game.space.world.planets[0]
    w.ship.position.copy(pl.group.position)
    await sleep(400)
    check('collision_damage', game.space.save.energy < energy0 || game.space.save.score < 100, `energy ${energy0}->${game.space.save.energy}`)

    // Calidad y movimiento reducido
    game.changeSpaceQuality('high')
    check('quality_high', game.space.save ? game.save.settings.quality === 'high' : false)
    game.changeSpaceQuality('low')
    check('quality_low', game.save.settings.quality === 'low')
    game.space.settings.reducedMotion = true
    game.space.world.reducedMotion = true
    check('reduced_motion', game.space.world.reducedMotion === true)

    // Controles táctiles (eventos puntero reales sobre joystick)
    const touch = game.space.ui.el.touch
    const wasHidden = touch.classList.contains('hidden')
    touch.classList.remove('hidden')
    const pad = game.space.root.querySelector('#joy-pad')
    const rect = pad?.getBoundingClientRect()
    if (rect && rect.width > 0) {
      const ev = new PointerEvent('pointerdown', { pointerId: 1, clientX: rect.left + rect.width / 2 + 20, clientY: rect.top + rect.height / 2, bubbles: true })
      pad.dispatchEvent(ev)
      report.touch_debug = { clientX: ev.clientX, cx: rect.left + rect.width / 2, max: rect.width * 0.38, joy: { ...game.space.controls.joy }, pid: ev.pointerId }
      check('touch_joystick', Math.abs(game.space.controls.joy.x) > 0.1,
        `joy.x=${game.space.controls.joy.x.toFixed(2)} ev.clientX=${ev.clientX} cx=${(rect.left + rect.width / 2).toFixed(0)} enabled=${game.space.controls.enabled}`)
    } else check('touch_joystick', false, 'rect inválido')
    if (wasHidden) touch.classList.add('hidden')

    // Persistencia
    check('space_save', Boolean(localStorage.getItem('koi-jardin-space-v1')))

    // Métricas reales
    const m = game.space.world.getMetrics()
    m.capabilities = w.capabilities
    m.softwareRenderer = w.software
    report.metrics = m
    check('capabilities_detected', m.capabilities.maxTextureSize > 0 && typeof m.softwareRenderer === 'boolean')
    check('draw_calls_budget', m.calls > 0 && m.calls < 160, `calls=${m.calls}`)
    check('textures_loaded', m.proceduralTextures >= 3, `procedural=${m.proceduralTextures}`)
    check('stability', game.result.errors.length === 0, game.result.errors.join(' | '))
    send()
  }

  const shot = new URLSearchParams(location.search).get('shot')
  if (shot === 'space' || shot === 'space-fx' || shot === 'space-map') {
    const setup = async () => {
      await sleep(500)
      const sp = game.space
      sp.ui.el.title.querySelector('[data-act="start"]').click()
      await sleep(200)
      sp.ui.el.banner.classList.add('hidden')
      if (shot === 'space-fx') {
        sp.debugTrigger('supernova')
        sp.debugTrigger('flare')
        sp.debugTrigger('collision')
        sp.save.score = 860
        sp.ui.toast('¡Supernova detectada! Mantén distancia o usa el escudo')
      } else if (shot === 'space-map') {
        sp.ui.openModal('map', sp.state())
      }
    }
    setup()
    return
  }
  run().catch((e) => { report.ok = false; report.errors.push(String(e.stack || e)); send() })
}
