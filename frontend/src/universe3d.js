import { colors, seats, matchCurve, matchPath } from './tournamentLayout'
import * as T from 'three'
import { cameraControls } from './camera'

const palette = ['#70f6c3', '#ffba67', '#f9984e', '#bee4dc', '#45f5e3', '#ffa445', '#ffda87']
const duelPositions = [
  [0, 174, 52],
  [212, 143, 25],
  [-226, -151, -59],
  [0, -183, -24],
  [-295, 49, -34],
  [278, -49, 31],
  [0, 0, 0],
].map((p) => new T.Vector3(...p))

function shine(color) {
  return new T.ShaderMaterial({
    uniforms: {
      tint: { value: new T.Color(color) },
      power: { value: 1 },
      lamp: { value: new T.Vector2() },
    },
    vertexShader: `varying vec3 n;
      void main(){n=normalize(normalMatrix*normal);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 n; uniform vec3 tint; uniform float power;uniform vec2 lamp;
    void main(){
      float edge=pow(1.-max(0.,n.z),2.35);
      vec3 light=normalize(vec3(-.5+lamp.x,.78+lamp.y,.35));
      float lit=max(0.,dot(light,n));
      float spark=pow(lit,28.);
      vec3 c=tint*(.003+pow(lit,4.)*.12+edge*(.34+1.3*lit)+spark*.5);
      gl_FragColor=vec4(c*power+vec3(spark*.32+pow(edge,6.)*.6),1.);
      #include <colorspace_fragment>
    }`,
  })
}
function haloTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [p, a] of [
    [0, 0.04],
    [0.47, 0.18],
    [0.51, 0.48],
    [0.54, 0.22],
    [0.7, 0.07],
    [1, 0],
  ])
    g.addColorStop(p, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}
function body(i, texture, positions, tournament) {
  const group = new T.Group()
  group.position.copy(positions[i])
  const color = tournament ? colors[i] : palette[i]
  const sphere = new T.Mesh(new T.SphereGeometry(1, 48, 32), shine(color))
  const halo = new T.Sprite(
    new T.SpriteMaterial({ map: texture, color, blending: T.AdditiveBlending, depthWrite: false }),
  )
  halo.scale.setScalar(3.91)
  const cage = new T.IcosahedronGeometry(1.008, tournament ? 3 : i < 4 ? 1 : 4)
  const net = new T.LineSegments(
    new T.WireframeGeometry(cage),
    new T.LineBasicMaterial({ color, transparent: true, opacity: 0.28, blending: T.AdditiveBlending }),
  )
  const dots = new T.Points(
    cage,
    new T.PointsMaterial({
      color,
      size: 0.027,
      sizeAttenuation: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  )
  dots.material.size = i < 4 ? 1.3 : 2.5
  group.add(sphere, halo, net, dots)
  if (tournament || i === 4 || i === 5) {
    const disc = new T.Group()
    disc.rotation.x = 1.34
    disc.rotation.y = i === 4 ? -0.2 : 0.16
    for (let k = 0; k < 3; k++) {
      const ring = new T.Mesh(
        new T.RingGeometry(1.25 + k * 0.115, 1.27 + k * 0.115, 128),
        new T.MeshBasicMaterial({
          color,
          side: T.DoubleSide,
          transparent: true,
          opacity: k === 1 ? 0.9 : 0.38,
          blending: T.AdditiveBlending,
        }),
      )
      disc.add(ring)
    }
    group.add(disc)
  }
  return { group, sphere, net, dots, halo }
}

export function createUniverse(canvas, stage, onLoss) {
  const tournament = stage.hasAttribute('data-seats')
  const positions = tournament
    ? seats[Number(stage.dataset.seats)].map((p) => new T.Vector3(...p))
    : duelPositions
  const edges = [...stage.querySelectorAll('[data-from]')].map((g) => {
    const layout = seats[positions.length]
    const controls = matchCurve(layout[+g.dataset.from], layout[+g.dataset.to]).map(
      (p) => new T.Vector3(...p),
    )
    return {
      controls,
      projected: controls.map(() => new T.Vector3()),
      paths: g.querySelectorAll('path'),
    }
  })
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(
    (2 * Math.atan(260 / 1100) * 180) / Math.PI,
    900 / 520,
    10,
    3000,
  )
  const root = new T.Group()
  scene.add(root)
  const texture = haloTexture()
  const bodies = positions.map((_, i) => body(i, texture, positions, tournament))
  bodies.forEach((b) => root.add(b.group))
  const stars = []
  for (let i = 0; i < 520; i++) {
    const a = i * 2.39996,
      r = 115 + ((i * 73) % 333)
    stars.push(Math.cos(a) * r, Math.sin(a) * r * 0.56, Math.sin(i * 13) * 125)
  }
  const dust = new T.Points(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(stars, 3)),
    new T.PointsMaterial({
      size: 1.4,
      sizeAttenuation: false,
      color: '#edcb93',
      opacity: 0.37,
      transparent: true,
    }),
  )
  root.add(dust)
  const labels = [...stage.querySelectorAll('[data-body]')].sort(
    (a, b) => Number(a.dataset.body) - Number(b.dataset.body),
  )
  const paths = [...stage.querySelectorAll('.connection')].map((g) => g.querySelectorAll('path'))
  const points = positions.map(() => new T.Vector3())
  const lamp = new T.Vector2()
  let frame,
    disposed = false,
    last = 0,
    model,
    visible = true,
    quality = Math.min(devicePixelRatio, innerWidth < 700 ? 1.45 : 1.8)
  function invalidate() {
    if (!disposed && visible && !frame) frame = requestAnimationFrame(draw)
  }
  const controls = cameraControls(stage, invalidate)
  function resize() {
    if (!stage.clientWidth) return
    renderer.setPixelRatio(quality)
    renderer.setSize(stage.clientWidth, stage.clientHeight, false)
    invalidate()
  }
  // Project the same world anchors into screen space for native HTML controls
  // and SVG connection hit areas. No React updates during camera movement.
  let lastProjection
  function project() {
    camera.updateMatrixWorld()
    root.updateMatrixWorld()
    for (let i = 0; i < points.length; i++) {
      const p = points[i]
        .copy(positions[i])
        .applyMatrix4(root.matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse)
      const scale = (1100 / -p.z) * camera.zoom
      p.applyMatrix4(camera.projectionMatrix)
      p.x = (1 + p.x) * 450
      p.y = (1 - p.y) * 260
      const label = labels[i]
      const margin = (i < 4 ? 30 : 55) * scale
      const clipped = p.x < margin || p.x > 900 - margin || p.y < margin || p.y > 520 - margin
      label.style.opacity = clipped ? '0' : ''
      label.style.pointerEvents = clipped ? 'none' : ''
      label.style.left = p.x / 9 + '%'
      label.style.top = p.y / 5.2 + '%'
      label.style.setProperty('--depth', Math.max(0.81, Math.min(1.65, scale)))
      label.style.zIndex = Math.round((1 - p.z) * 1000)
    }
    if (tournament) {
      for (const { controls, projected, paths } of edges) {
        controls.forEach((control, i) => {
          const p = projected[i].copy(control).applyMatrix4(root.matrixWorld).project(camera)
          p.x = (1 + p.x) * 450
          p.y = (1 - p.y) * 260
        })
        const d = matchPath(projected)
        paths.forEach((path) => path.setAttribute('d', d))
      }
      return
    }
    const { x, y } = points[6]
    paths.forEach((group, i) => {
      const p = points[i]
      const bend = (i % 2 ? 1 : -1) * 0.14
      const mid = (x + p.x) / 2 + (y - p.y) * bend + ' ' + ((y + p.y) / 2 + (p.x - x) * bend)
      const d = i < 4 ? `M${x} ${y} Q${mid} ${p.x} ${p.y}` : `M${p.x} ${p.y} Q${mid} ${x} ${y}`
      group.forEach((path) => path.setAttribute('d', d))
    })
  }
  let slow = 0
  function draw(time) {
    frame = null
    if (!model || disposed || !visible) return
    const dt = Math.min(45, time - last || 16)
    last = time
    const moving = controls.tick(dt)
    if (moving && dt > 30 && ++slow > 12 && quality > 1) {
      quality = 1
      resize()
    }
    const v = controls.current
    root.rotation.set(v.pitch, v.yaw, 0, 'YXZ')
    camera.position.set(v.x, v.y, 1100)
    camera.zoom = v.zoom
    camera.updateProjectionMatrix()
    const { hover, active, outcomes, end, pair, playing } = model
    for (let i = 0; i < bodies.length; i++) {
      const { group, sphere, net, dots, halo } = bodies[i]
      const highlighted = hover === i || (tournament && model.connected[i])
      const muted = hover !== null && !highlighted && i !== 6
      const strength = highlighted ? 1.6 : muted ? 0.39 : active === i ? 1.35 : 1
      const radius = tournament
        ? model.leaders[i]
          ? 88
          : 76
        : i < 4
          ? 39 + 17 * Math.sqrt(outcomes[i].rounds.length / end)
          : i === 6
            ? 82
            : 88
      group.scale.setScalar(radius * (highlighted ? 1.05 : 1))
      sphere.material.uniforms.power.value = strength
      sphere.material.uniforms.lamp.value.copy(lamp)
      net.material.opacity = (i < 4 ? 0.17 : 0.32) * strength
      halo.material.opacity = 0.84 * strength
      dots.material.opacity = 0.95 * strength
      if (tournament) {
        const rings = group.children[4]
        rings.rotation.set(1.18, 0.18, i * 0.52)
        rings.children.forEach((ring, j) => {
          ring.visible = model.leaders[i] || (j === 0 && highlighted)
        })
      } else if (i === 4 || i === 5) {
        const strategy = pair[i - 4],
          rings = group.children[4]
        rings.rotation.z = strategy === 'random' ? 0.55 : 0
        rings.rotation.x = strategy === 'random' ? 1.04 : strategy === 'tit_for_tat' ? 1.36 : 1.22
        rings.children.forEach((ring, j) => {
          ring.visible = j === 1 || strategy === 'random' || (strategy === 'tit_for_tat' && j === 2)
        })
      }
      if (!controls.reduced.matches && playing && (active === i || i >= 4))
        net.rotation.y += dt * 0.00028
      dots.rotation.copy(net.rotation)
    }
    const projection = [v.yaw, v.pitch, v.x, v.y, v.zoom].map((n) => n.toFixed(4)).join(',')
    if (projection !== lastProjection) {
      project()
      lastProjection = projection
    }
    renderer.render(scene, camera)
    stage.dataset.camera = [v.yaw, v.pitch, v.x, v.y, v.zoom].map((n) => n.toFixed(3)).join(',')
    if (moving || (playing && !controls.reduced.matches)) invalidate()
  }
  function pointer(e) {
    if (controls.reduced.matches || e.pointerType !== 'mouse') return
    const box = stage.getBoundingClientRect()
    lamp.set((e.clientX - box.left) / box.width - 0.5, 0.5 - (e.clientY - box.top) / box.height)
    invalidate()
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(stage)
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) invalidate()
  })
  observer.observe(stage)
  stage.addEventListener('pointermove', pointer)
  canvas.addEventListener('webglcontextlost', onLoss)
  resize()
  return {
    update(next) {
      model = next
      invalidate()
    },
    focus(i) {
      controls.focus(positions[i])
    },
    destroy() {
      disposed = true
      cancelAnimationFrame(frame)
      controls.dispose()
      observer.disconnect()
      resizeObserver.disconnect()
      stage.removeEventListener('pointermove', pointer)
      canvas.removeEventListener('webglcontextlost', onLoss)
      scene.traverse((obj) => {
        obj.geometry?.dispose()
        obj.material?.dispose()
      })
      texture.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
