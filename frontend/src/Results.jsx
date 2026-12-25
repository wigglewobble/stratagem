import { useState } from 'react'
import Icon from './Icon'
import Chart from './Chart'
import './Results.css'

function Export({rows, filename}) {
  function download() {
    const csv = [Object.keys(rows[0]), ...rows.map(row => Object.values(row))]
      .map(fields => fields.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(','))
      .join('\r\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}))
    link.download = filename + '.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  return <button className="export" onClick={download}><Icon name="export" />CSV</button>
}

export function Matrix({ game, names }) {
  const { actions, payoffs, pure_nash_equilibria: pure, mixed_nash_equilibrium: mixed } = game
  const [cell, setCell] = useState(null)
  return <section className="matrix">
    <h2><Icon name="matrix" />Payoff matrix</h2>
    <p><span className="p0">A</span> rows · <span className="p1">B</span> columns · Points (A, B)</p>
    <table>
      <thead><tr><th>A / B</th>{actions.map(a => <th key={a}>{names[a]}</th>)}</tr></thead>
      <tbody>{actions.map((a, i) => <tr key={a}>
        <th scope="row">{names[a]}</th>
        {payoffs[i].map(([x,y], j) => {
          const equilibrium = pure.some(([u,v]) => u === a && v === actions[j])
          const active = cell?.i === i && cell.j === j
          return <td key={j} className={equilibrium ? 'equilibrium' : ''}>
            <button aria-pressed={active} onClick={() => setCell(active ? null : {i,j})}>
              <span className="sr-only">{`A ${names[a]} ${x}, B ${names[actions[j]]} ${y}${equilibrium ? ', Nash equilibrium' : ''}`}</span>
              <span aria-hidden="true" style={{'--order':i+j}}><b className="p0">{x}</b>, <b className="p1">{y}</b></span>
            </button>
          </td>
        })}
      </tr>)}</tbody>
    </table>
    <div aria-live="polite">{cell && <p className="outcome" key={cell.i + '-' + cell.j}>
      A plays {names[actions[cell.i]]} and earns {payoffs[cell.i][cell.j][0]}.
      {' '}B plays {names[actions[cell.j]]} and earns {payoffs[cell.i][cell.j][1]}.
    </p>}</div>
    <h3>Single-round Nash equilibrium</h3>
    {pure.map(([a,b]) => <p key={a+b}><span className="key" />A plays {names[a]}, B plays {names[b]}.</p>)}
    {mixed && Object.values(mixed).map((distribution, i) =>
      <p key={i}>{i ? 'B' : 'A'} · {Object.entries(distribution).map(([id, p]) => names[id] + ' ' + (100*p) + '%').join(', ')}</p>)}
    {!mixed && !pure.length && <p>No unique equilibrium found.</p>}
  </section>
}

export function Match({ data, names, sequence }) {
  const { simulation: sim, statistics: stats } = data
  const [highlight, setHighlight] = useState(null)
  return <>
    <section>
      <div className="row"><h2><Icon name="chart" />Match results</h2><span>{sim.rounds} {sim.rounds === 1 ? "round" : "rounds"} · {stats.ties} tied</span></div>
      <div className="scores">
        {['a','b'].map((s,i) => <div key={s} className={'score p'+i}>
          <b><span className={'dot p'+i} />{s.toUpperCase()} · {names[data['strategy_'+s]]}</b>
          <div><strong style={{viewTransitionName:'score-'+s}}>{sim['score_'+s]}</strong> pts</div>
          <dl>
            <div><dt>Wins</dt><dd>{stats['wins_'+s]}</dd></div>
            <div><dt>Win rate</dt><dd>{stats['win_rate_'+s].toFixed(1)}%</dd></div>
            <div><dt>Avg / round</dt><dd>{stats['average_score_'+s].toFixed(2)}</dd></div>
          </dl>
        </div>)}
      </div>
      <div className="row plot-title"><h3>Cumulative score by round</h3>
        <div className="legend">{['A','B'].map((player,i) =>
          <button key={player} aria-pressed={highlight === i}
            onClick={() => setHighlight(highlight === i ? null : i)}>Player {player}</button>)}</div>
      </div>
      <Chart history={sim.history} highlight={highlight} />
    </section>
    <History key={sequence} sim={sim} names={names} />
  </>
}

function History({sim, names}) {
  const [page, setPage] = useState(0)
  const size = 10
  const pages = Math.ceil(sim.rounds / size)
  return <section className="sheet">
    <div className="row"><h2><Icon name="history" />Round history</h2>
      <div className="pager"><Export rows={sim.history} filename="round-history" /><button aria-label="Previous page" disabled={!page} onClick={() => setPage(page-1)}><Icon name="left" /></button>
        {' '}{page+1} / {pages}{' '}
        <button aria-label="Next page" disabled={page+1===pages} onClick={() => setPage(page+1)}><Icon name="right" /></button></div>
    </div>
    <table>
      <thead><tr><th>Round</th><th>Player A</th><th>Player B</th><th>Points (A, B)</th></tr></thead>
      <tbody key={page} className="history">{sim.history.slice(page*size,(page+1)*size).map((r,i) =>
        <tr key={r.round} style={{"--order":i}}><td>{r.round}</td><td>{names[r.action_a]}</td><td>{names[r.action_b]}</td><Points a={r.payoff_a} b={r.payoff_b} /></tr>
      )}</tbody>
    </table>
  </section>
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
        <tbody>{data.leaderboard.map(r => <tr key={r.strategy} style={{viewTransitionName:'rank-'+r.strategy}}>
          <td>{1 + data.leaderboard.findIndex(s => s.total_score === r.total_score)}</td>
          <td>{names[r.strategy]}</td><td><div className="total"><span className="track"><span style={{width: Math.abs(r.total_score) / max * 100 + '%',
            background: r.total_score < 0 ? 'var(--b)' : 'var(--a)'}} /></span><b>{r.total_score}</b></div></td>
        </tr>)}</tbody>
      </table>
    </section>
    <section className="sheet"><div className="row"><h2><Icon name="history" />Match breakdown</h2>
        <Export rows={data.matches} filename="match-breakdown" /></div>
      <table><thead><tr><th>Player A</th><th>Player B</th><th>Points (A, B)</th></tr></thead>
        <tbody>{data.matches.map(r => <tr key={r.strategy_a+'-'+r.strategy_b}>
          <td>{names[r.strategy_a]}</td><td>{names[r.strategy_b]}</td><Points a={r.score_a} b={r.score_b} />
        </tr>)}</tbody>
      </table>
    </section>
  </>
}