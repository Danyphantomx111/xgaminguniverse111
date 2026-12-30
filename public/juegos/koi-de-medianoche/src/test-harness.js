// Arnés de QA activable solo con ?test=1. Usa el juego real, dispara eventos
// reales y publica un informe en pantalla y por GET /__report?data=...

export function runTestHarness(game) {
  const report = { ok: true, errors: [], checks: [], fps: [] }
  const check = (name, cond, detail = '') => {
    report.checks.push({ name, pass: Boolean(cond), detail })
    if (!cond) report.ok = false
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const dialogAdvance = async () => {
    let idle = 0
    for (let i = 0; i < 30 && idle < 3; i++) {
      if (!game.ui.el.dialog.classList.contains('hidden')) {
        game.ui.nextDialog()
        idle = 0
        await sleep(50)
      } else { idle++; await sleep(50) }
    }
  }
  const place = (x, z) => game.koi.group.position.set(x, -1.4, z)
  const key = (type, k) => window.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true }))

  const run = async () => {
    await sleep(400)
    check('webgl_renderer', game.rendererOk, `software=${game.world?.software}`)
    check('title_screen', !game.ui.el.title.classList.contains('hidden'))
    check('koi_mesh_3d', Boolean(game.koi?.bodyGeo?.attributes?.position))
    check('world_zones', game.entities?.lanterns.length > 0 && game.entities.npcs.length === 4)

    // Nueva partida mediante botón real del DOM
    game.ui.el.title.querySelector('[data-act="new"]').click()
    await sleep(200)
    check('new_game_starts', game.mode === 'playing' || game.mode === 'dialog', `mode=${game.mode}`)
    await dialogAdvance()
    check('hud_visible', !game.ui.el.hud.classList.contains('hidden'))
    check('title_hidden', game.ui.el.title.classList.contains('hidden'))
    check('mission_1_active', game.missions.missionId === 'm1')

    // Movimiento 3D real con eventos de teclado
    const before = game.koi.group.position.clone()
    const f0 = game.frameCount
    key('keydown', 'w'); key('keydown', ' ')
    await sleep(2200)
    key('keyup', 'w'); key('keyup', ' ')
    const after = game.koi.group.position.clone()
    report.fps = +((game.frameCount - f0) / 2.2).toFixed(1)
    check('moves_in_3d', before.distanceTo(after) > 0.3, `delta=${before.distanceTo(after).toFixed(2)} fps=${report.fps}`)
    check('vertical_movement', after.y !== before.y, `y ${before.y.toFixed(2)} -> ${after.y.toFixed(2)}`)
    check('camera_follow', game.world.camera.position.distanceTo(after) < 25)

    // Guardado y recarga
    game.save.score += 7
    const saved = localStorage.getItem('koi-jardin-v3')
    check('save_written', Boolean(saved && JSON.parse(saved).version === 3))

    // Interfaz: inventario, mapa, personalización, ajustes
    for (const m of ['inventory', 'map', 'customize', 'settings', 'credits']) {
      game.ui.openModal(m)
      check(`modal_${m}`, !game.ui.el.modal.classList.contains('hidden'))
      game.ui.closeModal()
    }

    // Progresión de las 5 misiones mediante las mismas callbacks del juego
    const positions = {
      m1: [3, -5], m2: [-43, -29], m3: [33, -25], m4: [-30, 30], m5: [28, 30],
    }
    game.mode = 'playing'
    game.controls.enabled = true
    for (let step = 0; step < 5; step++) {
      const mid = game.missions.missionId
      if (!mid) break
      if (mid === 'm1') {
        for (let i = 0; i < 5; i++) game.missions.onLantern({ zone: 'luna' })
        place(...positions.m1)
        game.interact()
      } else if (mid === 'm2') {
        for (let i = 0; i < 4; i++) game.missions.onLantern({ zone: 'bosque' })
        place(...positions.m2)
        game.interact()
      } else if (mid === 'm3') {
        for (const id of ['luna', 'agua', 'llama']) game.missions.onRune({ id })
        place(...positions.m3)
        report.m3_interact = Boolean(game.interact())
        report.m3_debug = {
          active: game.missions.active,
          mid: game.missions.missionId,
          runes: game.missions.state.runeOrder.join(','),
          pos: [game.koi.group.position.x, game.koi.group.position.y, game.koi.group.position.z],
          dist: Math.hypot(game.koi.group.position.x - 33, game.koi.group.position.z - 25),
        }
      } else if (mid === 'm4') {
        for (let i = 0; i < 3; i++) game.missions.onBabySafe({})
      } else if (mid === 'm5') {
        for (let i = 0; i < 3; i++) game.missions.onAnchor({ mesh: { visible: true }, purified: false })
        place(...positions.m5)
        game.interact()
      }
      await dialogAdvance()
      game.mode = 'playing'
      game.controls.enabled = true
      await sleep(100)
      check(`mission_${step + 1}_completed`, game.save.completedMissions.includes(`m${step + 1}`),
        `index=${game.save.missionIndex} mid=${game.missions.missionId} active=${game.missions.active} outro=${game.missions.pendingOutro} state=${JSON.stringify(game.missions.state)}`)
    }
    check('all_5_missions', game.save.completedMissions.length === 5)
    check('no_auto_admin', !game.save.roles && !game.save.isAdmin)
    check('run_errors', game.result.errors.length === 0, game.result.errors.join(' | '))

    // Informe visible + envío al servidor local para lectura automatizada
    const box = document.createElement('div')
    box.style.cssText = 'position:fixed;left:8px;top:8px;z-index:999;background:#06101f;border:1px solid #8fe9ff;color:#fff;font:11px monospace;padding:8px;max-width:92vw;pointer-events:none'
    box.textContent = `QA ${report.ok ? 'PASS' : 'FAIL'} · ${report.checks.filter((c) => c.pass).length}/${report.checks.length} · err:${game.result.errors.length}`
    document.body.appendChild(box)
    const data = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(report)))))
    const img = new Image()
    img.src = `/__report?data=${data}`
  }

  const shot = new URLSearchParams(location.search).get('shot')
  if (shot) {
    const setup = async () => {
      await sleep(400)
      if (shot === 'dialog') {
        game.ui.el.title.querySelector('[data-act="new"]').click()
        return
      }
      game.startChapter(0, true)
      game.ui.el.banner.classList.add('hidden')
      game.koi.group.position.set(0, -1.4, -2)
      game.controls.camPos.set(0, 5, 6.5)
      if (shot === 'map') game.ui.openModal('map')
      if (shot === 'customize') game.ui.openModal('customize')
      if (shot === 'finale') {
        game.save.completedMissions = ['m1', 'm2', 'm3', 'm4', 'm5']
        game.save.missionIndex = 5
        game.save.memories = ['recuerdo-1', 'recuerdo-2', 'recuerdo-3']
        game.save.score = 1240
        game.ui.openModal('finale')
      }
    }
    setup()
    return
  }
  run().catch((e) => {
    report.ok = false
    report.errors.push(String(e.stack || e))
    const img = new Image()
    img.src = `/__report?data=${encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(report)))))}`
  })
}
