const tau = 2 * Math.PI
const fixed = (n) => n.toFixed(1)
const point = ([x, y]) => fixed(x) + ',' + fixed(y)
const ticks = Array.from({ length: 120 }, (_, i) => {
  const a = (tau * i) / 120
  const at = (r) => point([r * Math.cos(a), r * Math.sin(a)])
  return 'M' + at(148) + 'L' + at(i % 5 ? 151 : 156)
}).join('')

const anchors = [
  [-80, -70],
  [80, -70],
  [-80, 70],
  [80, 70],
]
const colors = ['#51dacd', '#ffbc70', '#ffeecc', '#c78c60']

// Each arc represents one returned match. Reverse seat orders curve in
// opposite directions, and self-play produces a loop at the strategy node.
function Circuit({ matches, entries, selected, positions }) {
  const max = Math.max(1, ...matches.map((m) => Math.abs(m.score_a - m.score_b)))
  return (
    <g fill="none">
      <circle r="157" stroke="#775e42" />
      <path d={ticks} stroke="var(--gold)" />
      <circle r="130" stroke="#35291d" strokeWidth="15" />
      <circle r="130" stroke="var(--gold)" strokeDasharray="1 6" strokeWidth="10" />
      <circle r="64" stroke="#b78349" strokeDasharray="12 4" />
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
            stroke={score_a === score_b ? '#b1a99b' : colors[score_a > score_b ? i : j]}
            strokeWidth={1.5 + (4 * Math.abs(score_a - score_b)) / max}
            opacity={selected < 0 || [i, j].includes(selected) ? 0.92 : 0.1}
          />
        )
      })}
    </g>
  )
}

export default function Surface({ names, entries, standings, matches, focus, setFocus }) {
  const positions = entries?.length === 2 ? [anchors[0], anchors[3]] : anchors
  const nodes = entries
  const selected = entries.indexOf(focus)
  function toggle(i) {
    setFocus(focus === entries[i] ? null : entries[i])
  }
  return (
    <div className="surface circuit">
      <svg viewBox="-300 -180 600 360" aria-hidden="true">
        <Circuit matches={matches ?? []} entries={entries} selected={selected} positions={positions} />
        {nodes.map((_, i) => {
          const [x, y] = positions[i]
          const r = 13
          return (
            <g key={i} style={{ color: colors[i] }} opacity={selected < 0 || selected === i ? 1 : 0.3}>
              <path
                d={`M${x} ${y}l${x * 0.65} ${y * 0.61}H${x * 2.43}`}
                stroke="currentColor"
                fill="none"
              />
              <g transform={`translate(${x} ${y})`} stroke="currentColor" fill="none">
                <circle className="hit" r={23} onClick={() => toggle(i)} />
                <circle r={r + 6} strokeDasharray="2 4" />
                <circle r={r} fill="#100d09" />
                <circle r={r * 0.6} className="pulse" fill="currentColor" />
              </g>
            </g>
          )
        })}
      </svg>
      {nodes.map((id, i) => {
        const label = names[id]
        return (
          <button
            key={i}
            style={{ '--beam': colors[i] }}
            className={'beacon pin' + anchors.indexOf(positions[i])}
            title={'Trace ' + label}
            aria-pressed={selected === i}
            data-lit={selected === i}
            onClick={() => toggle(i)}
          >
            {<span className="sr-only">Trace </span>}
            {label}
            <span>{standings?.find((s) => s.strategy === id)?.total_score ?? 'Ready'}</span>
          </button>
        )
      })}
      <div className="core">
        {entries.length}
        <small>Entrants</small>
      </div>
    </div>
  )
}
