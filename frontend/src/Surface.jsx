import { memo, useMemo } from 'react'

// Project a spherical lattice into the display plane. The lattice is a
// coordinate guide. Colored points and links are drawn separately from data.
const tau = 2 * Math.PI
function project(lon, lat) {
  const x = 135 * Math.cos(lat) * Math.cos(lon)
  const y = 135 * Math.sin(lat)
  const z = 135 * Math.cos(lat) * Math.sin(lon)
  return [x, y * 0.95 - z * 0.312, z * 0.95 + y * 0.312]
}
const fixed = (n) => n.toFixed(1)
const point = ([x, y]) => fixed(x) + ',' + fixed(y)
const rings = Array.from({ length: 29 }, (_, i) =>
  Array.from({ length: 73 }, (_, j) => project((j * tau) / 72, ((i - 14) * tau) / 60)),
)
const grid = rings
  .map(
    (ring, i) =>
      'M' +
      ring.map(point).join('L') +
      (i ? ring.map((p, j) => 'M' + point(p) + 'L' + point(rings[i - 1][j])).join('') : ''),
  )
  .join('')
const ticks = Array.from({ length: 120 }, (_, i) => {
  const a = (tau * i) / 120
  const at = (r) => point([r * Math.cos(a), r * Math.sin(a)])
  return 'M' + at(148) + 'L' + at(i % 5 ? 151 : 156)
}).join('')

const Globe = memo(function Globe() {
  return (
    <g>
      <defs>
        <radialGradient id="ocean">
          <stop stopColor="#031b2b" />
          <stop offset=".7" stopColor="#024760" stopOpacity=".44" />
          <stop offset=".96" stopColor="#047594" stopOpacity=".48" />
          <stop offset="1" stopColor="#52eeff" stopOpacity=".75" />
        </radialGradient>
        <linearGradient id="polar">
          <stop stopColor="#17baff" />
          <stop offset=".5" stopColor="#53f6ff" />
          <stop offset="1" stopColor="#64ffbd" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#polar)">
        <path d="M-320 0H320M0 -178V178" stroke="#39829c" strokeDasharray="2 6" />
        <circle r="163" opacity=".25" />
        <circle r="159" strokeWidth="3" strokeDasharray="43 99 7 6 7 340" opacity=".7" />
        <path d={ticks} opacity=".8" />
        <circle r="140" strokeDasharray="1 4" />
        <circle r="135" fill="url(#ocean)" />
        <path d={grid} strokeWidth=".5" opacity=".24" transform="rotate(-18)" />
        {[18, -21, -8].map((angle, i) => (
          <g transform={'rotate(' + angle + ')'} key={i}>
            <ellipse rx={202 + i * 18} ry={41 + i * 11} opacity=".5" strokeWidth=".8" />
            <ellipse
              className="orbit"
              rx={202 + i * 18}
              ry={41 + i * 11}
              strokeDasharray="38 380"
              strokeWidth="1.6"
            />
          </g>
        ))}
      </g>
    </g>
  )
})

const anchors = [
  [-80, -70],
  [80, -70],
  [-80, 70],
  [80, 70],
]
const colors = ['#5be8ff', '#71ffd1', '#45baff', '#41ebb4']

// Sample at most 240 rounds, mapping each to the quadrant for its action pair.
// Counts in the readouts always include the entire history.
function network(history, actions) {
  const groups = anchors.map(() => ({ count: 0, dots: [], edges: [] }))
  const stride = Math.ceil(history.length / 240)
  history.forEach(({ action_a, action_b }, i) => {
    const k = actions.indexOf(action_a) * 2 + actions.indexOf(action_b)
    const g = groups[k]
    g.count++
    if (i % stride) return
    const [x, y] = anchors[k]
    const t = (g.dots.length + 1) * 2.39996
    const r = 19 + 48 * ((i * 0.618 + 0.32) % 1)
    const p = [x * 0.76 + r * Math.cos(t), y * 0.8 + r * Math.sin(t)]
    const scale = Math.max(1, Math.hypot(...p) / 132)
    p[0] /= scale
    p[1] /= scale
    g.edges.push('M' + point([x, y]) + 'L' + point(p) + 'L' + point(g.dots.at(-1) ?? [0, 0]))
    g.dots.push(p)
  })
  return groups
}

// Each arc represents one returned match. Reverse seat orders curve in
// opposite directions, and self-play produces a loop at the strategy node.
function Circuit({ matches, entries, selected, positions }) {
  const max = Math.max(1, ...matches.map((m) => Math.abs(m.score_a - m.score_b)))
  return (
    <g fill="none">
      <circle r="157" stroke="#23617b" />
      <path d={ticks} stroke="var(--a)" />
      <circle r="130" stroke="#16495c" strokeWidth="15" />
      <circle r="130" stroke="var(--a)" strokeDasharray="1 6" strokeWidth="10" />
      <circle r="64" stroke="#2ba3bc" strokeDasharray="12 4" />
      {matches.map(({ strategy_a, strategy_b, score_a, score_b }) => {
        const i = entries.indexOf(strategy_a),
          j = entries.indexOf(strategy_b)
        const [x, y] = positions[i],
          [u, v] = positions[j]
        const control = [(x + u) / 2 + (y - v) * 0.5, (y + v) / 2 + (u - x) * 0.5]
        const d =
          i === j
            ? `M${x} ${y}c${x * 0.7} ${-y * 0.15} ${-x * 0.15} ${y * 0.7} 0 0`
            : `M${x} ${y}Q${point(control)} ${u} ${v}`
        return (
          <path
            key={i + '-' + j}
            d={d}
            className="chord"
            stroke={score_a === score_b ? '#a3c4dc' : colors[score_a > score_b ? i : j]}
            strokeWidth={1.5 + (4 * Math.abs(score_a - score_b)) / max}
            opacity={selected < 0 || [i, j].includes(selected) ? 0.92 : 0.1}
          />
        )
      })}
    </g>
  )
}

export default function Surface({
  history,
  game,
  names,
  active,
  select,
  entries,
  standings,
  inspected,
  matches,
  focus,
  setFocus,
}) {
  const groups = useMemo(() => history && network(history, game.actions), [history, game])
  const positions = entries?.length === 2 ? [anchors[0], anchors[3]] : anchors
  const nodes = entries || anchors
  const selected = entries ? entries.indexOf(focus) : active
  function toggle(i) {
    if (entries) setFocus(focus === entries[i] ? null : entries[i])
    else select(i)
  }
  const row = history?.[inspected - 1]
  const current = row
    ? game.actions.indexOf(row.action_a) * 2 + game.actions.indexOf(row.action_b)
    : selected
  return (
    <div className="surface">
      <svg viewBox="-300 -180 600 360" aria-hidden="true">
        {entries ? (
          <Circuit matches={matches ?? []} entries={entries} selected={selected} positions={positions} />
        ) : (
          <Globe />
        )}
        {nodes.map((_, i) => {
          const [x, y] = positions[i]
          const group = groups?.[i]
          const r = group ? 5 + 18 * Math.sqrt(group.count / history.length) : 13
          return (
            <g key={i} style={{ color: colors[i] }} opacity={current < 0 || current === i ? 1 : 0.3}>
              {group && (
                <>
                  <path
                    stroke="currentColor"
                    strokeWidth=".8"
                    opacity=".6"
                    fill="none"
                    d={group.edges.join('')}
                  />
                  {group.dots.map(([cx, cy], j) => (
                    <circle cx={cx} cy={cy} r={j % 4 ? 1.8 : 3} key={j} fill="currentColor" />
                  ))}
                </>
              )}
              <path
                d={`M${x} ${y}l${x * 0.65} ${y * 0.61}H${x * 2.43}`}
                stroke="currentColor"
                fill="none"
              />
              <g transform={`translate(${x} ${y})`} stroke="currentColor" fill="none">
                <circle className="hit" r={23} onClick={() => toggle(i)} />
                <circle r={r + 6} strokeDasharray="2 4" />
                <circle r={r} fill="#031c2a" />
                <circle r={r * 0.6} className="pulse" fill="currentColor" />
              </g>
            </g>
          )
        })}
      </svg>
      {nodes.map((id, i) => {
        const a = game.actions[Math.floor(i / 2)],
          b = game.actions[i % 2]
        const label = entries ? names[id] : names[a][0] + ' / ' + names[b][0]
        return (
          <button
            key={i}
            style={{ '--beam': colors[i] }}
            className={'beacon pin' + anchors.indexOf(positions[i])}
            title={entries ? 'Trace ' + label : undefined}
            aria-label={
              entries ? undefined : names[a] + ' / ' + names[b] + ', ' + groups[i].count + ' rounds'
            }
            aria-pressed={selected === i}
            data-lit={current === i}
            onClick={() => toggle(i)}
          >
            {entries && <span className="sr-only">Trace </span>}
            {label}
            <span>
              {entries
                ? (standings?.find((s) => s.strategy === id)?.total_score ?? 'Ready')
                : groups[i].count + '×'}
            </span>
          </button>
        )
      })}
      <div className="core" data-long={(inspected ?? history?.length) >= 1000}>
        {entries ? entries.length : (inspected ?? history.length)}
        <small>{entries ? 'entrants' : inspected != null ? 'round' : 'rounds'}</small>
      </div>
    </div>
  )
}
