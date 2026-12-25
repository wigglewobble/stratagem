import { Equilibrium } from './Lessons'
import { memo, useState } from 'react'
import Icon from './Icon'
import Chart from './Chart'
import './Results.css'

function Export({ rows, filename }) {
  function download() {
    const csv = [Object.keys(rows[0]), ...rows.map((row) => Object.values(row))]
      .map((fields) => fields.map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(','))
      .join('\r\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.download = filename + '.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  return (
    <button className="export" onClick={download}>
      <Icon name="export" />
      CSV
    </button>
  )
}

export function Matrix({
  game,
  names,
  history,
  cell,
  setCell,
  preview,
  setPreview,
  inspected,
  replay,
  analytics,
}) {
  const { actions, payoffs, pure_nash_equilibria: pure } = game
  const current = preview ?? cell
  const row = history?.[inspected - 1]
  const visits = current && replay?.outcomes?.[current.i * 2 + current.j].rounds
  return (
    <aside>
      <section className="matrix">
        <div className="row">
          <h2>Payoff matrix</h2>
        </div>
        <table>
          <thead>
            <tr>
              <th>
                <span className="p0">A ↓</span> <span className="p1">B →</span>
              </th>
              {actions.map((a) => (
                <th key={a}>{names[a]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {actions.map((a, i) => (
              <tr key={a}>
                <th scope="row">{names[a]}</th>
                {payoffs[i].map(([x, y], j) => {
                  const equilibrium = pure.some(([u, v]) => u === a && v === actions[j])
                  const active = cell?.i === i && cell.j === j
                  const outcome = { i, j, a, b: actions[j] }
                  const lit = row?.action_a === a && row.action_b === actions[j]
                  return (
                    <td key={j} className={equilibrium ? 'equilibrium' : ''}>
                      <button
                        aria-pressed={active}
                        data-round={lit}
                        onPointerEnter={(e) => {
                          if (e.pointerType === 'mouse') setPreview(outcome)
                        }}
                        onPointerLeave={() => setPreview(null)}
                        onClick={() => {
                          setPreview(null)
                          setCell(active ? null : outcome)
                        }}
                      >
                        <span className="sr-only">{`A ${names[a]} ${x}, B ${names[actions[j]]} ${y}${equilibrium ? ', Nash equilibrium' : ''}`}</span>
                        <span aria-hidden="true" className="pair">
                          {x}, {y}
                        </span>
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div aria-live="polite" className="outcome">
          {current ? (
            <p>
              A plays {names[current.a]} and earns {payoffs[current.i][current.j][0]}. B plays{' '}
              {names[current.b]} and earns {payoffs[current.i][current.j][1]}.
              {history && ' ' + visits.length + ' of ' + history.length + ' rounds.'}
            </p>
          ) : null}
          {cell && !!visits?.length && (
            <button
              className="visit"
              onClick={() => replay.seek(visits.find((n) => n > inspected) ?? visits[0])}
            >
              Inspect {visits.length === 1 ? 'round ' + visits[0] : 'next occurrence'}{' '}
              <Icon name="right" />
            </button>
          )}
        </div>
      </section>
      <Equilibrium game={game} names={names} cell={cell} choose={setCell} />
      {analytics && history && <Distribution actions={actions} names={names} history={history} />}
    </aside>
  )
}

const Distribution = memo(function Distribution({ actions, names, history }) {
  return (
    <div className="distribution">
      <small>{names[actions[0]]} rate</small>
      {['a', 'b'].map((s, i) => {
        const percent =
          (100 * history.filter((r) => r['action_' + s] === actions[0]).length) / history.length
        return (
          <div className={'p' + i} key={s}>
            {s.toUpperCase()}
            <div className="track">
              <span style={{ width: percent + '%', background: 'currentColor' }} />
            </div>
            {percent.toFixed(1)}%
          </div>
        )
      })}
    </div>
  )
})

export function Scores({ data, names }) {
  const { simulation: sim, statistics: stats } = data
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className={
        Math.max(Math.abs(sim.score_a), Math.abs(sim.score_b)) >= 1000 ? 'scores long' : 'scores'
      }
    >
      {['a', 'b'].map((s, i) => (
        <div key={s} className={'score p' + i}>
          <b>
            {s.toUpperCase()} · {names[data['strategy_' + s]]}
          </b>
          <div>
            <strong style={{ viewTransitionName: 'score-' + s }}>{sim['score_' + s]}</strong> pts
          </div>
          <dl>
            <div>
              <dt>Wins</dt>
              <dd>{stats['wins_' + s]}</dd>
            </div>
            <div>
              <dt>Win rate</dt>
              <dd>{stats['win_rate_' + s].toFixed(1)}%</dd>
            </div>
            <div>
              <dt>Avg / round</dt>
              <dd>{stats['average_score_' + s].toFixed(2)}</dd>
            </div>
          </dl>
        </div>
      ))}
    </div>
  )
}

export function Match({
  replay,
  data,
  names,
  sequence,
  inspect,
  outcome,
  pinned,
  analytics,
  highlight,
  setHighlight,
}) {
  const { simulation: sim, statistics: stats } = data
  const { row, scores } = replay.frame
  return (
    <>
      <section className="match">
        <div className="row plot-title">
          <h2>Score trajectory</h2>
          <div className="legend">
            {['A', 'B'].map((player, i) => (
              <button
                key={player}
                aria-pressed={highlight === i}
                onClick={() => setHighlight(highlight === i ? null : i)}
              >
                <span className="sr-only">Player </span>
                {player}
              </button>
            ))}
          </div>
        </div>
        <p className="summary" aria-live="polite">
          Cumulative points · {sim.rounds} {sim.rounds === 1 ? 'round' : 'rounds'} · {stats.ties} tied
        </p>
        <Chart
          key={sequence}
          inspect={inspect}
          replay={replay}
          outcome={outcome}
          history={sim.history}
          highlight={highlight}
        />
        {analytics && (
          <div className="round-readout" aria-live="polite">
            <b>Round {replay.round}</b>
            {row && (
              <>
                <span className="p0">
                  A · {names[row.action_a]} ({row.payoff_a})
                </span>
                <span className="p1">
                  B · {names[row.action_b]} ({row.payoff_b})
                </span>
              </>
            )}
            <span>Total · {scores.join(' / ')}</span>
          </div>
        )}
      </section>
      {analytics && (
        <History
          outcome={pinned}
          key={sequence + '-' + (pinned ? pinned.a + pinned.b : 'all')}
          sim={sim}
          names={names}
          inspect={inspect}
          round={replay.round}
        />
      )}
    </>
  )
}

const History = memo(function History({ sim, names, inspect, round, outcome }) {
  const [page, setPage] = useState(0)
  const size = 10
  const [filter, setFilter] = useState(outcome ? 'selected' : 'all')
  const rows = sim.history.filter((r) => {
    if (filter === 'selected') return outcome?.a === r.action_a && outcome.b === r.action_b
    if (filter === 'all') return true
    return Math.sign(r.payoff_a - r.payoff_b) === Number(filter)
  })
  const pages = Math.max(1, Math.ceil(rows.length / size))
  return (
    <section className="sheet">
      <div className="row">
        <h2>
          <Icon name="history" />
          Round history
        </h2>
        <div className="pager">
          <Export rows={sim.history} filename="round-history" />
          <button aria-label="Previous page" disabled={!page} onClick={() => setPage(page - 1)}>
            <Icon name="left" />
          </button>{' '}
          {page + 1} / {pages}{' '}
          <button aria-label="Next page" disabled={page + 1 === pages} onClick={() => setPage(page + 1)}>
            <Icon name="right" />
          </button>
        </div>
      </div>
      <label className="filter">
        Show{' '}
        <select
          value={filter}
          onChange={(e) => {
            setPage(0)
            setFilter(e.target.value)
          }}
        >
          <option value="all">All rounds</option>
          {outcome && (
            <option value="selected">
              {names[outcome.a]} / {names[outcome.b]}
            </option>
          )}
          <option value="1">A wins</option>
          <option value="-1">B wins</option>
          <option value="0">Ties</option>
        </select>
        {rows.length} rounds · CSV includes all
      </label>
      <table>
        <thead>
          <tr>
            <th>Round</th>
            <th>Player A</th>
            <th>Player B</th>
            <th>Points (A, B)</th>
          </tr>
        </thead>
        <tbody key={page} className="history">
          {!rows.length && (
            <tr>
              <td colSpan={4}>No rounds match this filter.</td>
            </tr>
          )}
          {rows.slice(page * size, (page + 1) * size).map((r, i) => (
            <tr key={r.round} style={{ '--order': i }}>
              <td>
                <button
                  aria-pressed={round === r.round}
                  aria-label={'Inspect round ' + r.round}
                  onClick={() => inspect(r.round)}
                >
                  {r.round}
                </button>
              </td>
              <td>{names[r.action_a]}</td>
              <td>{names[r.action_b]}</td>
              <Points a={r.payoff_a} b={r.payoff_b} />
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
})

function Points({ a, b }) {
  return (
    <td>
      <span className="p0">{a}</span>, <span className="p1">{b}</span>
    </td>
  )
}

export function Tournament({ data, names, focus, matchup, selectMatch }) {
  const max = Math.max(1, ...data.leaderboard.map((r) => Math.abs(r.total_score)))
  return (
    <>
      <section className="sheet leaders">
        <div className="row">
          <h2>
            <Icon name="cup" />
            Leaderboard
          </h2>
        </div>
        <p>
          Final standings · {data.total_matches} matches · {data.rounds_per_match} rounds each · Both
          scores count in self-play.
        </p>
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>Strategy</th>
              <th>Total points</th>
            </tr>
          </thead>
          <tbody>
            {data.leaderboard.map((r) => (
              <tr
                data-first={r.total_score === data.leaderboard[0].total_score}
                data-traced={focus === r.strategy}
                key={r.strategy}
                style={{ viewTransitionName: 'rank-' + r.strategy }}
              >
                <td>{1 + data.leaderboard.findIndex((s) => s.total_score === r.total_score)}</td>
                <td>{names[r.strategy]}</td>
                <td>
                  <div className="total">
                    <span className="track">
                      <span
                        style={{
                          width: (Math.abs(r.total_score) / max) * 100 + '%',
                          background: r.total_score < 0 ? 'var(--b)' : 'var(--a)',
                        }}
                      />
                    </span>
                    <b>{r.total_score}</b>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="sheet breakdown">
        <div className="row">
          <h2>
            <Icon name="history" />
            Match breakdown
          </h2>
          <Export rows={data.matches} filename="match-breakdown" />
        </div>
        <table>
          <thead>
            <tr>
              <th>Player A</th>
              <th>Player B</th>
              <th>Points (A, B)</th>
              <th>Inspect</th>
            </tr>
          </thead>
          <tbody>
            {data.matches.map((r, index) => (
              <tr
                data-traced={focus === r.strategy_a || focus === r.strategy_b}
                key={r.strategy_a + '-' + r.strategy_b}
              >
                <td>{names[r.strategy_a]}</td>
                <td>{names[r.strategy_b]}</td>
                <Points a={r.score_a} b={r.score_b} />
                <td>
                  <button
                    aria-pressed={matchup === index}
                    onClick={() => selectMatch(index)}
                    aria-label={'Inspect match ' + (index + 1)}
                  >
                    View <Icon name="right" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}

export function Frequency({ outcomes, history, game, names, outcome, select }) {
  const counts = outcomes.map((o) => o.rounds.length)
  const colors = ['var(--a)', 'var(--b)', '#db7b32', '#76736f']
  return (
    <section className="frequency">
      <h2>Outcome frequency</h2>
      <div className="freq-body">
        <div className="ring" data-long={history.length >= 1000}>
          <svg viewBox="0 0 110 110" aria-hidden="true">
            {counts.map((count, i) => {
              const start = (counts.slice(0, i).reduce((a, b) => a + b, 0) * 100) / history.length
              const share = (100 * count) / history.length
              return (
                <circle
                  key={i}
                  cx="55"
                  cy="55"
                  r="43"
                  pathLength="100"
                  stroke={colors[i]}
                  fill="none"
                  strokeWidth="17"
                  strokeDasharray={Math.max(0, share - 0.45) + ' 100'}
                  strokeDashoffset={-start}
                />
              )
            })}
          </svg>
          {history.length}
          <small>Rounds</small>
        </div>
        <div className="freq-list">
          {counts.map((count, i) => {
            const a = names[game.actions[Math.floor(i / 2)]],
              b = names[game.actions[i % 2]]
            return (
              <button
                key={i}
                className="beacon"
                style={{ '--beam': colors[i] }}
                aria-label={a + ' / ' + b + ', ' + count + ' rounds'}
                aria-pressed={!!outcome && outcome.i * 2 + outcome.j === i}
                onClick={() => select(i)}
              >
                {a[0]} / {b[0]}
                <span className="sr-only">{count}</span>
                <b>{((100 * count) / history.length).toFixed(1)}%</b>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
