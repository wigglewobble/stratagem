import { memo, useMemo, useState } from 'react'

function buildSeries(frames) {
  const scores = frames.map((f) => f.scores)
  let low = 0,
    high = 0
  for (const [a, b] of scores) {
    low = Math.min(low, a, b)
    high = Math.max(high, a, b)
  }
  const target = Math.max(1, (high - low) / 5)
  const unit = 10 ** Math.floor(Math.log10(target))
  const step = [1, 2, 2.5, 5, 10].map((n) => n * unit).find((n) => n >= target && Number.isInteger(n))
  const bottom = Math.floor(low / step) * step
  const top = Math.max(bottom + step, Math.ceil(high / step) * step)
  const ticks = Array.from({ length: 1 + (top - bottom) / step }, (_, i) => bottom + i * step)
  const x = (i) => (i * 100) / (scores.length - 1)
  const y = (n) => ((top - n) * 100) / (top - bottom)
  const lines = [0, 1].map((i) => scores.map((pair, j) => x(j) + ',' + y(pair[i])).join(' '))
  return { scores, ticks, x, y, lines, area: `0,${y(0)} ${lines[0]} 100,${y(0)}` }
}

export default function Chart({ history, highlight, inspect, outcome, replay }) {
  const { scores, ticks, x, y, lines, area } = useMemo(() => buildSeries(replay.frames), [replay.frames])
  const [hover, setHover] = useState(null)
  const end = history.length
  const round = replay.round
  const steps = Math.min(5, end)
  const [a, b] = scores[round]
  const tip = hover ?? round

  return (
    <div className="plot" data-highlight={highlight}>
      {ticks.map((n) => (
        <div key={n} className="gridline" style={{ top: y(n) + '%' }}>
          <span>{n}</span>
        </div>
      ))}
      {Array.from({ length: steps + 1 }, (_, i) => {
        const t = Math.round((end * i) / steps)
        return (
          <span key={t} className="tick" style={{ left: x(t) + '%' }}>
            {t}
          </span>
        )
      })}
      <svg
        style={{ viewTransitionName: 'curves' }}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        role="img"
        aria-label="Cumulative points by round. Player A solid, player B dashed."
      >
        <defs>
          <linearGradient id="wash" x2="0" y2="1">
            <stop stopColor="var(--a)" stopOpacity=".38" />
            <stop offset="1" stopColor="var(--a)" stopOpacity=".015" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#wash)" className="p0" />
        {lines.map((points, i) => (
          <polyline
            key={i}
            className={'p' + i}
            stroke="currentColor"
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeDasharray={i ? '6 4' : undefined}
            points={points}
          />
        ))}
      </svg>
      <Ribbon history={history} outcome={outcome} />
      {scores[round].map((n, i) => (
        <span key={i} className={'marker p' + i} style={{ left: x(round) + '%', top: y(n) + '%' }} />
      ))}
      {(round !== end || hover !== null) && (
        <div className="guide" style={{ left: x(tip) + '%' }}>
          {hover !== null && (
            <div className={x(tip) > 50 ? 'tip flip' : 'tip'}>
              Round {tip}
              <br />A · {scores[tip][0]} pts
              <br />B · {scores[tip][1]} pts
            </div>
          )}
        </div>
      )}
      <input
        type="range"
        min="0"
        max={end}
        value={round}
        aria-label="Inspect round"
        aria-valuetext={`Round ${round}, A ${a} points, B ${b} points`}
        onFocus={() => replay.pause()}
        onBlur={() => setHover(null)}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          setHover(Math.round(end * Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))))
        }}
        onPointerLeave={() => setHover(null)}
        onChange={(event) => inspect(Number(event.target.value))}
      />
    </div>
  )
}

const Ribbon = memo(function Ribbon({ history, outcome }) {
  const paths = [[], [], []]
  let count = 0
  history.forEach(({ payoff_a: a, payoff_b: b, action_a, action_b }, i) => {
    if (outcome && (action_a !== outcome.a || action_b !== outcome.b)) return
    count++
    paths[a > b ? 0 : a < b ? 1 : 2].push('M' + i + ' 0v1')
  })
  return (
    <div className="ribbon" aria-hidden="true">
      <svg viewBox={`0 0 ${history.length} 1`} preserveAspectRatio="none">
        {paths.map((path, i) => (
          <path
            key={i}
            stroke={['var(--a)', 'var(--b)', '#736d62'][i]}
            d={path.join('')}
            transform="translate(.5 0)"
          />
        ))}
      </svg>
      <span>
        {outcome ? (
          count + ' of ' + history.length + ' rounds match this cell'
        ) : (
          <>
            Round winners · <b className="p0">A</b> / <b className="p1">B</b> / Tie
          </>
        )}
      </span>
    </div>
  )
})
