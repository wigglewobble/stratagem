// Input and camera state stay outside React. Only selection changes go to the app.
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
const home = { yaw: 0, pitch: 0, x: 0, y: 0, zoom: 1 }
export function cameraControls(stage, invalidate) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const current = { ...home },
    goal = { ...home }
  const pointers = new Map()
  let vx = 0,
    vy = 0,
    dragged = false,
    previous = 0
  function stop() {
    vx = vy = 0
  }
  function update() {
    goal.pitch = clamp(goal.pitch, -0.92, 0.92)
    goal.zoom = clamp(goal.zoom, 0.7, 2.1)
    goal.x = clamp(goal.x, -330, 330)
    goal.y = clamp(goal.y, -216, 216)
    invalidate()
  }
  function focus(pos) {
    stop()
    Object.assign(goal, home)
    if (pos) {
      // Swing the selected player toward the viewer without losing the opponent.
      const player = Math.abs(pos.x) > 260
      Object.assign(
        goal,
        player
          ? { yaw: -Math.sign(pos.x) * 0.5, x: pos.x * 0.27, zoom: 1.06 }
          : stage.clientWidth < 560
            ? { x: pos.x * 0.15, pitch: pos.y * 0.0014, zoom: 0.97 }
            : { x: pos.x * 0.18, y: pos.y * 0.14, zoom: 1.08, pitch: pos.y * 0.0016 },
      )
    }
    update()
  }
  function pan(dx, dy) {
    const scale = 900 / stage.clientWidth / goal.zoom
    goal.x -= dx * scale
    goal.y += dy * scale
  }
  function down(e) {
    if (e.button > 2) return
    if (!pointers.size) dragged = false
    stop()
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button !== 0 || e.shiftKey })
    previous = e.timeStamp
  }
  function move(e) {
    const p = pointers.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    if (!dragged && Math.hypot(dx, dy) < 4) return
    dragged = true
    if (!stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId)
    const other = [...pointers.values()].find((q) => q !== p)
    if (other) {
      const before = Math.hypot(p.x - other.x, p.y - other.y)
      if (before > 5) goal.zoom *= Math.hypot(e.clientX - other.x, e.clientY - other.y) / before
      pan(dx / 2, dy / 2)
    } else if (p.pan) pan(dx, dy)
    else {
      const k = 2.8 / stage.clientWidth
      const dt = Math.max(8, e.timeStamp - previous)
      goal.yaw += dx * k
      goal.pitch += dy * k
      vx = clamp((dx * k) / dt, -0.003, 0.003)
      vy = clamp((dy * k) / dt, -0.003, 0.003)
    }
    previous = e.timeStamp
    p.x = e.clientX
    p.y = e.clientY
    update()
  }
  function up(e) {
    pointers.delete(e.pointerId)
    if (e.timeStamp - previous > 75 || reduced.matches) stop()
  }
  function wheel(e) {
    if (e.altKey) return
    e.preventDefault()
    goal.zoom *= Math.exp(-clamp(e.deltaY * (e.deltaMode ? 18 : 1), -140, 140) * 0.0016)
    update()
  }
  function key(e) {
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (dx || dy) {
      if (e.shiftKey) pan(dx * 30, dy * 30)
      else {
        goal.yaw += dx * 0.15
        goal.pitch += dy * 0.15
      }
    } else if (['+', '=', '-'].includes(e.key)) goal.zoom *= e.key === '-' ? 0.86 : 1.16
    else if (e.key === 'Home') focus()
    else return
    e.preventDefault()
    update()
  }
  function tick(dt) {
    if (!pointers.size && Math.abs(vx) + Math.abs(vy) > 0.00003) {
      goal.yaw += vx * dt
      goal.pitch = clamp(goal.pitch + vy * dt, -0.92, 0.92)
      vx *= Math.exp(-dt / 105)
      vy *= Math.exp(-dt / 105)
    }
    let moving = false
    for (const prop of Object.keys(home)) {
      const delta = goal[prop] - current[prop]
      if (reduced.matches || Math.abs(delta) < 0.0001) current[prop] = goal[prop]
      else {
        current[prop] += delta * (1 - Math.exp(-dt / 78))
        moving = true
      }
    }
    return moving
  }
  const controller = new AbortController()
  const on = (node, type, fn, opts = {}) =>
    node.addEventListener(type, fn, { signal: controller.signal, ...opts })
  on(stage, 'pointerdown', down)
  on(window, 'pointermove', move)
  on(window, 'pointerup', up)
  on(window, 'pointercancel', up)
  on(stage, 'contextmenu', (e) => e.preventDefault())
  on(
    stage,
    'click',
    (e) => {
      if (dragged && e.detail) {
        e.stopPropagation()
        e.preventDefault()
      }
    },
    { capture: true },
  )
  on(stage, 'wheel', wheel, { passive: false })
  on(stage, 'keydown', key)
  on(stage, 'focusin', (e) => {
    if (e.target.matches('[data-body]:focus-visible')) focus()
  })
  return { current, focus, tick, reduced, dispose: () => controller.abort() }
}
