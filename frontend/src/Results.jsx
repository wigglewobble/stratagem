import { useState } from 'react'
import Icon from './Icon'
import Chart from './Chart'
import './Results.css'

export function Matrix({ game, names }) {
  const { actions, payoffs, pure_nash_equilibria: pure, mixed_nash_equilibrium: mixed } = game
  return <section className="matrix">
    <h2><Icon name="matrix" />Payoff matrix</h2>
    <p><span className="p0">A</span> rows · <span className="p1">B</span> columns · Points (A, B)</p>
    <table>
      <thead><tr><th>A / B</th>{actions.map(a => <th key={a}>{names[a]}</th>)}</tr></thead>
      <tbody>{actions.map((a, i) => <tr key={a}>
        <th scope="row">{names[a]}</th>
        {payoffs[i].map(([x,y], j) => <td key={j} className={pure.some(([u,v]) => u === a && v === actions[j]) ? 'equilibrium' : ''}><b className="p0">{x}</b>, <b className="p1">{y}</b></td>)}
      </tr>)}</tbody>
    </table>
    <h3>Single-round Nash equilibrium</h3>
    {pure.map(([a,b]) => <p key={a+b}><span className="key" />A plays {names[a]}, B plays {names[b]}.</p>)}
    {mixed && Object.values(mixed).map((distribution, i) =>
      <p key={i}>{i ? 'B' : 'A'} · {Object.entries(distribution).map(([id, p]) => names[id] + ' ' + (100*p) + '%').join(', ')}</p>)}
    {!mixed && !pure.length && <p>No unique equilibrium found.</p>}
  </section>
}

export function Match({ data, names }) {
  const { simulation: sim, statistics: stats } = data
  const [page, setPage] = useState(0)
  const size = 10
  const pages = Math.ceil(sim.rounds / size)
  return <>
    <section>
      <div className="row"><h2><Icon name="chart" />Match results</h2><span>{sim.rounds} {sim.rounds === 1 ? "round" : "rounds"} · {stats.ties} tied</span></div>
      <div className="scores">
        {['a','b'].map((s,i) => <div key={s} className={'score p'+i}>
          <b><span className={'dot p'+i} />{s.toUpperCase()} · {names[data['strategy_'+s]]}</b>
          <div><strong>{sim['score_'+s]}</strong> pts</div>
          <dl>
            <div><dt>Wins</dt><dd>{stats['wins_'+s]}</dd></div>
            <div><dt>Win rate</dt><dd>{stats['win_rate_'+s].toFixed(1)}%</dd></div>
            <div><dt>Avg / round</dt><dd>{stats['average_score_'+s].toFixed(2)}</dd></div>
          </dl>
        </div>)}
      </div>
      <div className="row plot-title"><h3>Cumulative score by round</h3>
        <div className="legend"><span>Player A</span><span>Player B</span></div>
      </div>
      <Chart history={sim.history} />
    </section>
    <section className="sheet">
      <div className="row"><h2><Icon name="history" />Round history</h2>
        <div className="pager"><button aria-label="Previous page" disabled={!page} onClick={() => setPage(page-1)}><Icon name="left" /></button>
          {' '}{page+1} / {pages}{' '}
          <button aria-label="Next page" disabled={page+1===pages} onClick={() => setPage(page+1)}><Icon name="right" /></button></div>
      </div>
      <table>
        <thead><tr><th>Round</th><th>Player A</th><th>Player B</th><th>Points (A, B)</th></tr></thead>
        <tbody>{sim.history.slice(page*size,(page+1)*size).map(r =>
          <tr key={r.round}><td>{r.round}</td><td>{names[r.action_a]}</td><td>{names[r.action_b]}</td><Points a={r.payoff_a} b={r.payoff_b} /></tr>
        )}</tbody>
      </table>
    </section>
  </>
}

function Points({a,b}) {
  return <td><span className="p0">{a}</span>, <span className="p1">{b}</span></td>
}

export function Tournament({ data, names }) {
  const max = Math.max(1, ...data.leaderboard.map(r => Math.abs(r.total_score)))
  return <>
    <section className="sheet">
      <div className="row"><h2><Icon name="cup" />Leaderboard</h2></div>
      <p>{data.total_matches} matches · {data.rounds_per_match} rounds each · Both scores count in self-play.</p>
      <table><thead><tr><th>Rank</th><th>Strategy</th><th>Total points</th></tr></thead>
        <tbody>{data.leaderboard.map(r => <tr key={r.strategy}>
          <td>{1 + data.leaderboard.findIndex(s => s.total_score === r.total_score)}</td>
          <td>{names[r.strategy]}</td><td><div className="total"><span className="track"><span style={{width: Math.abs(r.total_score) / max * 100 + '%',
            background: r.total_score < 0 ? 'var(--b)' : 'var(--a)'}} /></span><b>{r.total_score}</b></div></td>
        </tr>)}</tbody>
      </table>
    </section>
    <section className="sheet"><div className="row"><h2><Icon name="history" />Match breakdown</h2></div>
      <table><thead><tr><th>Player A</th><th>Player B</th><th>Points (A, B)</th></tr></thead>
        <tbody>{data.matches.map(r => <tr key={r.strategy_a+'-'+r.strategy_b}>
          <td>{names[r.strategy_a]}</td><td>{names[r.strategy_b]}</td><Points a={r.score_a} b={r.score_b} />
        </tr>)}</tbody>
      </table>
    </section>
  </>
}