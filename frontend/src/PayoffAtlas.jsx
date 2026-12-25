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
  const base = (u, v) => [196 + 207 * u - 139 * v, 137 + 29 * u + 48 * v]
  function point(u, v) {
    const score = (1 - u) * ((1 - v) * p[0][0] + v * p[0][1]) + u * ((1 - v) * p[1][0] + v * p[1][1])
    const [x, y] = base(u, v)
    return [x, y - 16 - (99 * (score - floor)) / span]
  }
  const steps = Array.from({ length: 33 }, (_, i) => i / 32)
  return (
    <figure className="atlas">
      <svg
        viewBox="0 0 460 230"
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
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="24" x2="0" y2="200">
            <stop stopColor="#fff7dd" />
            <stop offset=".36" stopColor="currentColor" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".35" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="currentColor" strokeWidth=".7" opacity=".23">
          {steps
            .filter((_, i) => i % 4 === 0)
            .map((t) => (
              <path
                key={t}
                d={'M' + base(t, 0) + 'L' + base(t, 1) + 'M' + base(0, t) + 'L' + base(1, t)}
              />
            ))}
        </g>
        <g stroke={'url(#' + id + ')'} strokeWidth=".95" fill="none">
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
              <path
                d={'M0 0V' + (base(i, j)[1] - y)}
                stroke="currentColor"
                opacity=".55"
                strokeDasharray="2 3"
              />
              <circle r="8" opacity=".2" />
              <circle r="3.6" stroke="#fff8e4" strokeWidth="1.4" />
              <text x={i < j ? -10 : 10} y={i === j ? -8 : 5} textAnchor={i < j ? 'end' : 'start'}>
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
