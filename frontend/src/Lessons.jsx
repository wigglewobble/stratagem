import { strategyText } from './strategyText'
import { useState } from 'react'

function deviations(game, i, j) {
  const p = game.payoffs
  return [p[1 - i][j][0] - p[i][j][0], p[i][1 - j][1] - p[i][j][1]]
}
export function Equilibrium({ game, names, cell, choose }) {
  const { actions, pure_nash_equilibria: pure, mixed_nash_equilibrium: mixed, payoffs } = game
  const [expanded, setExpanded] = useState(false)
  const [a, b] = pure[0] ?? []
  const i = actions.indexOf(a),
    j = actions.indexOf(b)
  const active = mixed ? expanded : cell?.a === a && cell?.b === b
  return (
    <section className={mixed ? 'nash mixed' : 'nash'}>
      <button
        className="equilibrium-toggle"
        aria-label="Explain equilibrium"
        aria-expanded={!!active}
        onClick={() => {
          if (mixed) {
            setExpanded(!expanded)
            choose(null)
          } else choose(active ? null : { a, b, i, j })
        }}
      >
        <span className="key" />
        Nash equilibrium <span>{active ? '−' : '+'}</span>
      </button>
      {pure.map(([x, y]) => (
        <p key={x + y}>
          ({names[x]}, {names[y]})
        </p>
      ))}
      {mixed &&
        Object.values(mixed).map((dist, k) => (
          <p key={k}>
            {k ? 'B' : 'A'} ·{' '}
            {Object.entries(dist)
              .map(([id, n]) => names[id] + ' ' + 100 * n + '%')
              .join(', ')}
          </p>
        ))}
      {!mixed && !pure.length && <p>No unique equilibrium found.</p>}
      <small>Neither player gains by switching alone in a single round.</small>
      {active && (
        <div className="proof">
          {mixed ? (
            <>
              Against an even split, either face earns ½ × 1 + ½ × (−1) = 0. Changing the mix alone still
              earns zero on average. No single outcome is stable.
            </>
          ) : (
            <>
              <div>
                A switches alone · {payoffs[i][j][0]} → {payoffs[1 - i][j][0]}
              </div>
              <div>
                B switches alone · {payoffs[i][j][1]} → {payoffs[i][1 - j][1]}
              </div>
              Both would earn less. Repeated play can still reward cooperation.
            </>
          )}
        </div>
      )}
    </section>
  )
}

export function Lesson({ game, names, cell, setCell, strategies }) {
  const { i = 0, j = 0 } = cell ?? {}
  const [chance, setChance] = useState(50)
  const [x, y] = deviations(game, i, j)
  function pick(r, c) {
    setCell({ i: r, j: c, a: game.actions[r], b: game.actions[c] })
  }
  const value = (n) => (n > 0 ? '+' + n : String(n))
  return (
    <div className="lesson">
      <h3>What if one player switches?</h3>
      <p>Hold the other action fixed. The matrix gives A’s points first and B’s second.</p>
      <div className="deviations">
        <button onClick={() => pick(1 - i, j)}>
          Switch A <b>{value(x)} pts</b>
        </button>
        <button onClick={() => pick(i, 1 - j)}>
          Switch B <b>{value(y)} pts</b>
        </button>
      </div>
      <p role="status">
        {x <= 0 && y <= 0
          ? 'Neither can improve. This is a pure Nash equilibrium.'
          : (x > 0 && y > 0 ? 'Both players can' : x > 0 ? 'A can' : 'B can') +
            ' improve by switching alone.'}
      </p>
      {game.mixed_nash_equilibrium && (
        <label>
          Probability B plays Heads · {chance}%
          <input type="range" value={chance} onChange={(e) => setChance(+e.target.value)} />
          <span>Expected points for A</span>
          {game.payoffs.map(([left, right], k) => (
            <div key={k}>
              {names[game.actions[k]]} ·{' '}
              {((chance * left[0] + (100 - chance) * right[0]) / 100).toFixed(2)}
            </div>
          ))}
        </label>
      )}
      <h3>Strategies</h3>
      <p>An action is a single move. A strategy tells a player how to choose each move.</p>
      {strategies.map((s) => (
        <details key={s.id}>
          <summary>{s.name}</summary>
          <p>{strategyText(s, strategies)}</p>
        </details>
      ))}
    </div>
  )
}
