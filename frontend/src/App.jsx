import { useEffect, useState, useRef } from 'react'
import { Match, Tournament, Matrix } from './Results'
import Icon from './Icon'
import { flushSync } from 'react-dom'
import './App.css'
import './motion.css'

// Only snapshot named elements on repeat runs. Keep input and navigation synchronous.
function updateResults(commit) {
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(() => flushSync(commit))
  } else {
    commit()
  }
}

function Guide({strategies}) {
  const dialog = useRef(null)
  return <>
    <button type="button" className="guide-button" aria-label="Strategy guide" aria-haspopup="dialog"
      onClick={() => dialog.current.showModal()}><Icon name="info" /></button>
    <dialog ref={dialog} aria-labelledby="guide-title">
      <div className="row">
        <h2 id="guide-title">Strategy guide</h2>
        <button type="button" onClick={() => dialog.current.close()}>Close</button>
      </div>
      {strategies.map(({id,name}) => <div className="definition" key={id}>
        <h3>{name}</h3>
        <p>{id === 'random' ? 'Chooses an action at random each round.'
          : id === 'tit_for_tat' ? `Starts with ${strategies[0].name}, then repeats the opponent’s previous action.`
          : `Plays ${name} every round, regardless of the opponent’s moves.`}</p>
      </div>)}
    </dialog>
  </>
}

async function request(path, signal, body) {
  const response = await fetch('/' + path, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
    ...(body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    throw new Error(typeof data?.detail === 'string' ? data.detail : 'Check the API connection and try again.')
  }
  return data
}

function Experiment({ game, strategies, tournament }) {
  const ids = strategies.map(s => s.id)
  const names = Object.fromEntries(strategies.map(s => [s.id, s.name]))
  const [pair, setPair] = useState(['tit_for_tat', 'random'])
  const [selected, setSelected] = useState(ids)
  const [rounds, setRounds] = useState('50')
  const [run, setRun] = useState(() => tournament ? null : {
    sequence: 0,
    body: {game: game.id, rounds: 50, strategy_a: pair[0], strategy_b: pair[1]},
  })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const showHint = (tournament ? selected : pair).includes('tit_for_tat')
  const busy = !!run && result?.request !== run && !error

  useEffect(() => {
    if (!run) return
    const controller = new AbortController()
    request(tournament ? 'tournament' : 'simulate', controller.signal, run.body)
      .then(data => {
        const commit = () => {
          if (!controller.signal.aborted) setResult({request: run, data})
        }
        if (run.repeat) updateResults(commit)
        else commit()
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setResult(null)
          setError(err.message)
        }
      })
    return () => controller.abort()
  }, [run, tournament])

  function submit(event) {
    event.preventDefault()
    setError('')
    const next = {
      game: game.id, rounds: Number(rounds),
      ...(tournament ? { strategies: selected } : { strategy_a: pair[0], strategy_b: pair[1] }),
    }
    setRun({body: next, repeat: !!result, sequence: (run?.sequence ?? 0) + 1})
  }

  return <main>
    <aside>
      <form onSubmit={submit}>
        <div className="row"><h2><Icon name="controls" />{tournament ? 'Tournament setup' : 'Match setup'}</h2>
          <Guide strategies={strategies} />
        </div>
        <fieldset disabled={!!busy}>
          {tournament ? <>
            <legend>Strategies · select at least two</legend>
            {strategies.map(({id, name}) => <label className="check" key={id}>
              <input type="checkbox" checked={selected.includes(id)} onChange={e =>
                setSelected(e.target.checked ? [...selected, id] : selected.filter(s => s !== id))} />
              {name}
            </label>)}
          </> : pair.map((value, i) => <label key={i}>
            <span className={'dot p' + i} />Player {i ? 'B' : 'A'}
            <select aria-label={i ? 'Player B' : 'Player A'} value={value} onChange={e => setPair(pair.map((s, j) => j === i ? e.target.value : s))}>
              {strategies.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>)}
          <div className="hint-slot" aria-hidden={!showHint}>
            <div><p className="hint"><Icon name="info" />Tit for Tat starts with {names[ids[0]]}, then copies the opponent’s last move.</p></div>
          </div>
          <label>Rounds per match <span className="limit">1 – 10,000</span>
            <input type="number" required min="1" max="10000" value={rounds} onChange={e => setRounds(e.target.value)} />
          </label>
          <button className="primary" disabled={tournament && selected.length < 2}>
            <Icon name="play" />{busy ? 'Running…' : tournament ? 'Run tournament' : 'Run simulation'}
          </button>
        </fieldset>
      </form>
      <Matrix game={game} names={names} />
    </aside>
    <div className="results" aria-live="polite" aria-busy={busy}>
      {error && <section role="alert">{error} Retry with the run button.</section>}
      {busy && !result && <section className="pending">Calculating scores…</section>}
      {!run && <section className="empty"><Icon name="cup" /><h2>Round robin</h2>
        <p>Run a tournament to rank the selected strategies by total score. Each plays itself and every other entrant. Asymmetric games include both seat orders.</p>
      </section>}
      {result && (tournament
        ? <Tournament data={result.data} names={names} />
        : <Match sequence={result.request.sequence} data={result.data} names={names} />)}
    </div>
  </main>
}

export default function App() {
  const [catalog, setCatalog] = useState(null)
  const [gameIndex, setGameIndex] = useState(0)
  const [tournament, setTournament] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all(['games', 'strategies'].map(path => request(path, controller.signal)))
      .then(([games, strategies]) => setCatalog({ games, strategies }))
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [])

  const game = catalog?.games[gameIndex]
  return <>
    <header><div className="wrap">
      <strong><img src="./favicon.svg" width="34" alt="" />Stratagem</strong>
      <nav aria-label="Mode">
        <button aria-pressed={!tournament} onClick={() => setTournament(false)}><Icon name="duel" />Head to head</button>
        <button aria-pressed={tournament} onClick={() => setTournament(true)}><Icon name="cup" />Tournament</button>
      </nav>
      <a href="/docs" target="_blank" rel="noreferrer">API docs <Icon name="external" /></a>
    </div></header>
    <div className="wrap">
      {failed ? <section role="alert">Unable to load games. Check the API connection. <button onClick={() => location.reload()}>Retry</button></section>
      : !game ? <p>Loading games…</p> : <>
        <div className="toolbar">
          <h1>{game.name}<Icon name="down" />
            <select aria-label="Game" value={gameIndex} onChange={e => setGameIndex(Number(e.target.value))}>
              {catalog.games.map((g, i) => <option key={g.id} value={i}>{g.name}</option>)}
            </select>
          </h1>
          <p key={game.id}>{game.id === 'matching_pennies'
            ? 'Player A wins when the coins match. Player B wins when they differ.'
            : 'Explore how cooperation and defection shape outcomes over repeated rounds.'}</p>
        </div>
        <Experiment key={game.id + tournament} game={game} strategies={catalog.strategies[game.id]} tournament={tournament} />
      </>}
    </div>
  </>
}