import { useState } from 'react'

export function Matrix({ game, names }) {
  const { actions, payoffs, pure_nash_equilibria: pure, mixed_nash_equilibrium: mixed } = game
  return <section className="matrix">
    <h2>Payoff matrix</h2>
    <p>Rows are A, columns are B. Each cell shows points for A and B.</p>
    <table>
      <thead><tr><th>A / B</th>{actions.map(a => <th key={a}>{names[a]}</th>)}</tr></thead>
      <tbody>{actions.map((a, i) => <tr key={a}>
        <th>{names[a]}</th>
        {payoffs[i].map(([x,y], j) => <td key={j}><b className="p0">{x}</b> , <b className="p1">{y}</b></td>)}
      </tr>)}</tbody>
    </table>
    <h3>Single-round Nash equilibrium</h3>
    {pure.map(([a,b]) => <p key={a+b}>A plays {names[a]}, B plays {names[b]}.</p>)}
    {mixed && Object.values(mixed).map((distribution, i) =>
      <p key={i}>{i ? 'B' : 'A'} · {Object.entries(distribution).map(([id, p]) => names[id] + ' ' + (100*p) + '%').join(', ')}</p>)}
    {!mixed && !pure.length && <p>No unique equilibrium found.</p>}
  </section>
}

function Chart({ history }) {
  const scores = [[0,0]]
  let low = 0, high = 1
  for (const row of history) {
    const [a,b] = scores.at(-1)
    const pair = [a + row.payoff_a, b + row.payoff_b]
    scores.push(pair)
    low = Math.min(low, ...pair)
    high = Math.max(high, ...pair)
  }
  const x = i => 92 + i * 560 / history.length
  const y = n => 205 - (n - low) * 180 / (high - low)
  const steps = Math.min(5, history.length)
  return <svg viewBox="0 0 690 245" role="img" aria-label="Cumulative points by round. Player A solid, player B dashed.">
    {Array.from({length: 5}, (_, i) => {
      const n = low + i * (high - low) / 4
      return <g key={i}><line x1={x(0)} x2={x(history.length)} y1={y(n)} y2={y(n)} stroke="#dfe6e3" />
        <text x="86" y={y(n)+5} textAnchor="end">{n}</text></g>
    })}
    {Array.from({length: steps + 1}, (_, i) => {
      const round = Math.round(history.length * i / steps)
      return <text key={i} x={x(round)} y="232" textAnchor="middle">{round}</text>
    })}
    {[0,1].map(i => <polyline key={i} className={'p'+i} stroke="currentColor" fill="none"
      strokeWidth="3" strokeLinejoin="round" strokeDasharray={i ? '7 4' : undefined}
      points={scores.map((pair,j) => x(j) + ',' + y(pair[i])).join(' ')} />)}
  </svg>
}

export function Match({ data, names }) {
  const { simulation: sim, statistics: stats } = data
  const [page, setPage] = useState(0)
  const size = 10
  const pages = Math.ceil(sim.rounds / size)
  return <>
    <section>
      <div className="row"><h2>Match results</h2><span>{sim.rounds} rounds · {stats.ties} tied</span></div>
      <div className="scores">
        {['a','b'].map((s,i) => <div key={s} className={'score p'+i}>
          <b><span className={'dot p'+i} />{s.toUpperCase()} · {names[data['strategy_'+s]]}</b>
          <div><strong>{sim['score_'+s]}</strong> pts</div>
          <span>{stats['wins_'+s]} wins ({stats['win_rate_'+s].toFixed(1)}%) · {stats['average_score_'+s].toFixed(2)} avg</span>
        </div>)}
      </div>
      <h3>Cumulative score by round</h3>
      <Chart history={sim.history} />
    </section>
    <section>
      <div className="row"><h2>Round history</h2>
        <div><button aria-label="Previous page" disabled={!page} onClick={() => setPage(page-1)}>‹</button>
          {' '}{page+1} / {pages}{' '}
          <button aria-label="Next page" disabled={page+1===pages} onClick={() => setPage(page+1)}>›</button></div>
      </div>
      <table>
        <thead><tr><th>Round</th><th>Player A</th><th>Player B</th><th>Points (A, B)</th></tr></thead>
        <tbody>{sim.history.slice(page*size,(page+1)*size).map(r =>
          <tr key={r.round}><td>{r.round}</td><td>{names[r.action_a]}</td><td>{names[r.action_b]}</td><td>{r.payoff_a}, {r.payoff_b}</td></tr>
        )}</tbody>
      </table>
    </section>
  </>
}

export function Tournament({ data, names }) {
  return <>
    <section>
      <h2>Leaderboard</h2>
      <p>{data.total_matches} matches · {data.rounds_per_match} rounds each · Both scores count in self-play.</p>
      <table><thead><tr><th>Rank</th><th>Strategy</th><th>Total points</th></tr></thead>
        <tbody>{data.leaderboard.map(r => <tr key={r.strategy}>
          <td>{1 + data.leaderboard.findIndex(s => s.total_score === r.total_score)}</td>
          <td>{names[r.strategy]}</td><td><b>{r.total_score}</b></td>
        </tr>)}</tbody>
      </table>
    </section>
    <section><h2>Match breakdown</h2>
      <table><thead><tr><th>Player A</th><th>Player B</th><th>Points (A, B)</th></tr></thead>
        <tbody>{data.matches.map(r => <tr key={r.strategy_a+'-'+r.strategy_b}>
          <td>{names[r.strategy_a]}</td><td>{names[r.strategy_b]}</td><td>{r.score_a}, {r.score_b}</td>
        </tr>)}</tbody>
      </table>
    </section>
  </>
}
