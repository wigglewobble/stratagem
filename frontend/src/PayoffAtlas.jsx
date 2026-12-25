import { useId, useState } from 'react'

// Height is expected payoff under independently mixed actions.
// Bilinear interpolation gives straight sections at fixed opponent probabilities.
export default function PayoffAtlas({ game, strategies }) {
  const id = useId()
  const [side, setSide] = useState(0)
  const actions = game.actions.map((id) => strategies.find((s) => s.id === id).name)
  const p = game.payoffs.map((row) => row.map((pair) => pair[side]))
  const floor = Math.min(...p.flat()),
    span = Math.max(...p.flat()) - floor || 1
  function point(u, v) {
    const score = (1 - u) * ((1 - v) * p[0][0] + v * p[0][1]) + u * ((1 - v) * p[1][0] + v * p[1][1])
    return [230 + 197 * (u - v), 119 + 42 * (u + v) - (101 * (score - floor)) / span]
  }
  const steps = Array.from({ length: 33 }, (_, i) => i / 32)
  return (
    <figure className="atlas">
      <svg
        viewBox="0 0 460 220"
        aria-label={
          'Expected payoff for player ' +
          (side ? 'B' : 'A') +
          ' as each player varies the probability of their second action.'
        }
        role="img"
      >
        <title>
          Height shows expected points. Moving right increases A’s probability of {actions[1]}. Moving
          left increases B’s.
        </title>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".24" />
          </linearGradient>
        </defs>
        <path
          fill="none"
          stroke="#ffffff35"
          strokeDasharray="2 4"
          d="M33 161L230 119L427 161L230 203Z M33 161V60M427 161V60M230 203V102"
        />
        <g stroke={'url(#' + id + ')'} strokeWidth=".85" fill="none">
          {steps.map((t) => (
            <path
              key={t}
              d={'M' + point(t, 0) + 'L' + point(t, 1) + 'M' + point(0, t) + 'L' + point(1, t)}
            />
          ))}
        </g>
        {[
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ].map(([i, j]) => {
          const [x, y] = point(i, j)
          return (
            <g key={i * 2 + j} transform={'translate(' + x + ' ' + y + ')'} fill="currentColor">
              <title>
                {actions[i]} / {actions[j]} · {p[i][j]} points
              </title>
              <circle r="3.2" />
              <text x={i < j ? -10 : 10} y={i === j ? -8 : 4} textAnchor={i < j ? 'end' : 'start'}>
                {p[i][j]}
              </text>
            </g>
          )
        })}
      </svg>
      <figcaption>
        Expected payoff
        {['A', 'B'].map((name, i) => (
          <button
            key={name}
            aria-label={'Plot player ' + name}
            aria-pressed={side === i}
            onClick={() => setSide(i)}
          >
            {name}
          </button>
        ))}
      </figcaption>
    </figure>
  )
}
