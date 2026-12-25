import { memo, useId, useMemo } from 'react'

// A low-discrepancy spherical mesh projected onto the front hemisphere.
// Mesh vertices are geometry. Bright orbit marks encode round outcomes.
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
const rad = Math.PI * 2
const fract = (n) => n - Math.floor(n)
const noise = (i) => fract(Math.sin(i * 452.82 + 9) * 43875.73)
const fixed = (n) => n.toFixed(2)
const mesh = list(126, (i) => {
  const z = (i + 0.5) / 126
  const r = 100 * Math.sqrt(1 - z * z)
  const t = (i + noise(i) * 0.36) * 2.399963
  return [r * Math.cos(t), r * Math.sin(t), 100 * z]
})
const edges = mesh
  .map(([x, y, z], i) =>
    mesh
      .slice(i + 1)
      .map(([u, v, w]) =>
        Math.hypot(x - u, y - v, z - w) < 32
          ? 'M' + fixed(x) + ' ' + fixed(y) + 'L' + fixed(u) + ' ' + fixed(v)
          : '',
      )
      .join(''),
  )
  .join('')

const Sphere = memo(function Sphere({ side }) {
  const id = useId()
  return (
    <g transform={side ? 'translate(516 273) scale(.98) rotate(142)' : 'translate(252 221) scale(1.09)'}>
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#000" />
          <stop offset=".65" stopColor="currentColor" stopOpacity=".035" />
          <stop offset=".88" stopColor="currentColor" stopOpacity=".11" />
          <stop offset=".985" stopColor="currentColor" stopOpacity=".38" />
          <stop offset="1" stopColor="#fff" stopOpacity=".83" />
        </radialGradient>
      </defs>
      <circle r="100" fill={'url(#' + id + ')'} stroke="currentColor" strokeWidth="1.3" />
      <g stroke="currentColor" fill="none">
        <path d={edges} opacity=".34" strokeWidth=".85" />
        <path d={edges} opacity=".09" strokeWidth=".6" transform="scale(-1 1)" />
        {list(5, (i) => (
          <ellipse
            key={i}
            rx="100"
            ry={67 + i * 6}
            transform={'rotate(' + i * 38 + ')'}
            opacity=".25"
            strokeWidth=".55"
          />
        ))}
        <circle r="99" strokeDasharray="50 84 16 125" strokeWidth="2.2" className="radiant" />
      </g>
      {mesh.map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={i % 7 === 0 ? 2.25 : 1.1}
          fill={i % 7 ? 'currentColor' : 'white'}
          opacity={i % 7 ? 0.6 : 1}
        />
      ))}
      {[2, 10, 14, 32, 56, 69].map((i) => (
        <g key={i} transform={'translate(' + mesh[i].slice(0, 2).join(' ') + ')'}>
          <circle r="6" filter="url(#blur)" fill="currentColor" />
          <path d="M-13 0H13M0 -5V5" stroke="white" strokeWidth=".5" />
          <circle r="2.3" fill="white" className="radiant" />
        </g>
      ))}
    </g>
  )
})

const Field = memo(function Field() {
  return (
    <g>
      <defs>
        <filter id="blur" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3.4" />
        </filter>
        <linearGradient id="exchange">
          <stop stopColor="#19e8e0" />
          <stop offset=".31" stopColor="#3bfff4" />
          <stop offset=".55" stopColor="#fff1df" />
          <stop offset=".83" stopColor="#ffab53" />
          <stop offset="1" stopColor="#ff872b" />
        </linearGradient>
        {['#08dbde', '#ff8b2a'].map((color, i) => (
          <radialGradient key={i} id={'haze' + i}>
            <stop stopColor={color} stopOpacity=".19" />
            <stop offset=".57" stopColor={color} stopOpacity=".16" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <g fill="none" stroke="url(#exchange)">
        {[196, 219, 236].map((r, i) => (
          <circle key={i} cx="380" cy="248" r={r} opacity={i === 2 ? 0.3 : 0.12} strokeWidth=".7" />
        ))}
        {[178, 246, 309].map((rx, i) => (
          <ellipse key={i} cx="380" cy="467" rx={rx} ry={rx / 9} opacity=".17" strokeWidth=".7" />
        ))}
        {list(6, (i) => (
          <ellipse
            key={i}
            cx="380"
            cy="248"
            rx={351 + i * 2}
            ry={55 + i * 2}
            transform={'rotate(' + (-9 - i * 0.5) + ' 380 248)'}
            strokeWidth={i === 3 ? 1.8 : 0.65}
            opacity={i === 3 ? 0.9 : 0.26}
          />
        ))}
        <ellipse
          cx="380"
          cy="248"
          rx="357"
          ry="61"
          color="#efa758"
          transform="rotate(-10.5 380 248)"
          strokeDasharray="83 204 2 95"
          className="radiant moving"
          strokeWidth="2.6"
        />
      </g>
      <ellipse cx="382" cy="480" rx="202" ry="15" fill="url(#haze0)" />
      {list(440, (i) => {
        const t = noise(i) * rad,
          r = 92 + noise(i + 41) ** 3 * 270
        const x = 380 + r * Math.cos(t)
        return (
          <circle
            key={i}
            cx={x}
            cy={248 + r * 0.64 * Math.sin(t)}
            r={i % 33 ? 0.7 : 1.35}
            opacity={noise(i + 16) * 0.76}
            fill={x < 375 ? 'var(--a)' : 'var(--b)'}
          />
        )
      })}
      <g fill="none" stroke="url(#exchange)">
        {list(45, (i) => {
          const t = i / 44
          return (
            <path
              key={i}
              d={`M280 ${119 + 197 * t} C${379 + 63 * t} ${144 + 277 * t},${362 + 89 * t} ${400 - 293 * t},530 ${367 - 190 * t}`}
              opacity={i % 9 ? 0.35 : 0.8}
              strokeWidth={i % 9 ? 0.56 : 1.15}
            />
          )
        })}
      </g>
      {[0, 1].map((i) => (
        <g key={i} color={i ? '#ff9a3d' : '#24e6e5'}>
          <circle cx={i ? 516 : 252} cy={i ? 273 : 221} r="179" fill={'url(#haze' + i + ')'} />
          <Sphere side={i} />
        </g>
      ))}
    </g>
  )
})

export default function Duel({ history, inspected, outcome, highlight, onHighlight }) {
  const marks = useMemo(() => {
    const points = []
    const step = Math.ceil(history.length / 160)
    for (let i = 0; i < history.length; i += step) {
      const t = (rad * i) / history.length - Math.PI / 2
      points.push({ row: history[i], x: 380 + 236 * Math.cos(t), y: 248 + 236 * Math.sin(t) })
    }
    return points
  }, [history])
  return (
    <div className="surface duel">
      <svg
        viewBox="0 0 760 510"
        role="img"
        aria-label={
          history.length > 160
            ? 'Outer ring shows sampled round winners. Full results in Analytics.'
            : 'Outer ring shows round winners, turquoise for A, amber for B and champagne for ties.'
        }
      >
        <Field />
        {marks.map(({ row, x, y }) => {
          const match = !outcome || (row.action_a === outcome.a && row.action_b === outcome.b)
          return (
            <circle
              key={row.round}
              cx={x}
              cy={y}
              fill={
                row.payoff_a === row.payoff_b
                  ? '#ffe9cd'
                  : row.payoff_a > row.payoff_b
                    ? 'var(--a)'
                    : 'var(--b)'
              }
              r={outcome && match ? 3 : 1.45}
              opacity={match ? 0.95 : 0.09}
            />
          )
        })}
      </svg>
      {['A', 'B'].map((name, i) => (
        <button
          key={i}
          className={'orb p' + i}
          aria-pressed={highlight === i}
          title={'Highlight player ' + name + ' on the chart'}
          aria-label={'Highlight player ' + name}
          onClick={() => onHighlight(highlight === i ? null : i)}
        >
          {name}
        </button>
      ))}
      <div className="dial" data-long={(inspected ?? history.length) >= 1000}>
        {inspected ?? history.length}
        <small>{inspected != null ? 'Round' : 'Rounds'}</small>
      </div>
    </div>
  )
}

export const Landscape = memo(function Landscape({ reverse }) {
  const id = useId()
  const point = (i, j) => {
    const u = i / 56,
      v = j / 18
    const x = 320 * u + 48 * v - 24
    const hill = (a, b, s) => Math.exp(-((u - a) ** 2 + (v - b) ** 2 * 0.13) / s)
    const y =
      56 +
      16 * v -
      48 * hill(reverse ? 0.31 : 0.66, 0.39, 0.019) -
      21 * hill(reverse ? 0.66 : 0.28, 0.6, 0.023)
    return fixed(x) + ',' + fixed(y)
  }
  return (
    <svg viewBox="0 0 320 80" className="landscape" aria-hidden="true">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x2="320">
          <stop stopColor="#71cece" stopOpacity="0" />
          <stop offset=".3" stopColor="#a1e4df" />
          <stop offset=".65" stopColor="#ffc986" />
          <stop offset="1" stopColor="#f99338" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g stroke={'url(#' + id + ')'} fill="none" strokeWidth=".55">
        {list(19, (j) => (
          <polyline key={j} points={list(57, (i) => point(i, j)).join(' ')} opacity=".65" />
        ))}
        {list(57, (i) => (
          <polyline key={i} points={list(19, (j) => point(i, j)).join(' ')} opacity=".55" />
        ))}
      </g>
    </svg>
  )
})
