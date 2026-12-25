import { useEffect, useMemo, useState, useRef } from 'react'
import { Scores, Match, Tournament, Matrix } from './Results'
import Surface from './Surface'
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

function Guide({ strategies }) {
  const dialog = useRef(null)
  return (
    <>
      <button
        type="button"
        className="guide-button"
        aria-label="Strategy guide"
        aria-haspopup="dialog"
        onClick={() => dialog.current.showModal()}
      >
        <Icon name="book" />
        Strategy guide
      </button>
      <dialog ref={dialog} aria-labelledby="guide-title">
        <div className="row">
          <h2 id="guide-title">Strategy guide</h2>
          <button type="button" onClick={() => dialog.current.close()} aria-label="Close">
            ×
          </button>
        </div>
        {strategies.map(({ id, name }, i) => (
          <div className="definition" key={id}>
            <span>0{i + 1}</span>
            <h3>{name}</h3>
            <p>
              {id === 'random'
                ? 'Chooses an action at random each round.'
                : id === 'tit_for_tat'
                  ? `Starts with ${strategies[0].name}, then repeats the opponent’s previous action.`
                  : `Plays ${name} every round, regardless of the opponent’s moves.`}
            </p>
          </div>
        ))}
      </dialog>
    </>
  )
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
    throw new Error(
      typeof data?.detail === 'string' ? data.detail : 'Check the API connection and try again.',
    )
  }
  return data
}

function Experiment({ game, strategies, tournament, picker }) {
  const ids = strategies.map((s) => s.id)
  const names = useMemo(() => Object.fromEntries(strategies.map((s) => [s.id, s.name])), [strategies])
  const arena = useRef(null)
  const [focus, setFocus] = useState(null)
  const [pair, setPair] = useState(['tit_for_tat', 'random'])
  const [selected, setSelected] = useState(ids)
  const [rounds, setRounds] = useState('50')
  const [run, setRun] = useState(() =>
    tournament
      ? null
      : {
          sequence: 0,
          body: { game: game.id, rounds: 50, strategy_a: pair[0], strategy_b: pair[1] },
        },
  )
  const [result, setResult] = useState(null)
  const [cell, setCell] = useState(null)
  const [inspected, inspect] = useState(null)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const showHint = (tournament ? selected : pair).includes('tit_for_tat')
  const busy = !!run && result?.request !== run && !error

  useEffect(() => {
    if (!run) return
    const controller = new AbortController()
    request(tournament ? 'tournament' : 'simulate', controller.signal, run.body)
      .then((data) => {
        const commit = () => {
          if (!controller.signal.aborted) setResult({ request: run, data })
        }
        if (run.repeat) updateResults(commit)
        else commit()
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setResult(null)
          setError(err.message)
        }
      })
    return () => controller.abort()
  }, [run, tournament])

  function submit(event) {
    event.preventDefault()
    if (matchMedia('(max-width:760px)').matches) {
      arena.current.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    }
    setError('')
    inspect(null)
    setFocus(null)
    const next = {
      game: game.id,
      rounds: Number(rounds),
      ...(tournament ? { strategies: selected } : { strategy_a: pair[0], strategy_b: pair[1] }),
    }
    setRun({ body: next, repeat: !!result, sequence: (run?.sequence ?? 0) + 1 })
  }

  const traced = result?.data.matches?.filter((m) => m.strategy_a === focus || m.strategy_b === focus)
  const history = result?.data.simulation?.history
  const outcome = preview ?? cell
  function selectNode(index) {
    const i = Math.floor(index / 2),
      j = index % 2
    setCell(cell?.i === i && cell.j === j ? null : { i, j, a: game.actions[i], b: game.actions[j] })
  }
  return (
    <main>
      <form onSubmit={submit} aria-label={tournament ? 'Tournament setup' : 'Match setup'}>
        <h2>
          <Icon name="controls" />
          Simulation setup
        </h2>
        {picker}
        <fieldset disabled={!!busy}>
          {tournament ? (
            <div className="entrants" role="group" aria-label="Strategies">
              <span>Pick at least two</span>
              {strategies.map(({ id, name }) => (
                <label className="check" key={id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(id)}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked ? [...selected, id] : selected.filter((s) => s !== id),
                      )
                    }
                  />
                  {name}
                </label>
              ))}
            </div>
          ) : (
            pair.map((value, i) => (
              <label key={i} className="player">
                <span className={'sigil p' + i}>
                  <Icon name={i ? 'diamond' : 'cube'} />
                </span>
                <span className={'p' + i}>Player {i ? 'B' : 'A'}</span>
                <select
                  aria-label={i ? 'Player B' : 'Player A'}
                  value={value}
                  onChange={(e) => setPair(pair.map((s, j) => (j === i ? e.target.value : s)))}
                >
                  {strategies.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            ))
          )}
          {!tournament && (
            <button
              type="button"
              className="swap"
              aria-label="Swap strategies"
              title="Swap strategies"
              onClick={() => setPair([pair[1], pair[0]])}
            >
              <Icon name="swap" />
            </button>
          )}
          <label htmlFor="rounds" className="round-label">
            Rounds per match <span className="limit">1 – 10,000</span>
          </label>
          <div className="stepper">
            <button
              type="button"
              aria-label="Decrease rounds"
              disabled={+rounds <= 1}
              onClick={() => setRounds(String(Math.min(10000, Math.ceil(+rounds) - 1)))}
            >
              −
            </button>
            <input
              id="rounds"
              type="number"
              required
              min="1"
              max="10000"
              value={rounds}
              onChange={(e) => setRounds(e.target.value)}
            />
            <button
              type="button"
              aria-label="Increase rounds"
              disabled={+rounds >= 10000}
              onClick={() => setRounds(String(Math.max(1, Math.floor(+rounds) + 1)))}
            >
              +
            </button>
          </div>
          <button className="primary" disabled={tournament && selected.length < 2}>
            <Icon name="play" />
            {busy ? 'Running…' : tournament ? 'Run tournament' : 'Run simulation'}
          </button>
        </fieldset>
        {showHint && (
          <p className="hint">
            <Icon name="info" />
            Tit for Tat starts with {names[ids[0]]}, then copies the opponent’s last move.
          </p>
        )}
        <Guide strategies={strategies} />
      </form>
      <Matrix
        game={game}
        names={names}
        history={history}
        cell={cell}
        setCell={setCell}
        preview={preview}
        setPreview={setPreview}
        inspected={inspected}
      />
      <div className="results" aria-busy={busy}>
        <section ref={arena} className="arena" aria-label={game.name}>
          <div className="mobile-name">{game.name}</div>
          <div className="row">
            <h2>
              <Icon name="orbit" />
              {tournament ? 'Tournament network' : 'Strategy field'}
            </h2>
            <span className="status" data-error={!!error} role="status">
              {error ? 'Interrupted' : busy ? 'Simulating' : result ? 'Complete' : 'Standby'}
            </span>
          </div>
          {error ? (
            <div className="message" role="alert">
              <Icon name="info" />
              {error} Retry with the run button.
            </div>
          ) : !result && busy ? (
            <div className="message">
              <Icon name="orbit" />
              Calculating scores…
            </div>
          ) : (
            <>
              <Surface
                game={game}
                names={names}
                history={history}
                inspected={inspected}
                entries={tournament ? (result?.request.body.strategies ?? selected) : null}
                focus={focus}
                setFocus={setFocus}
                matches={result?.data.matches}
                standings={result?.data.leaderboard}
                active={outcome ? 2 * outcome.i + outcome.j : -1}
                select={selectNode}
              />
              {!tournament && (
                <div className="field-key">
                  {outcome ? names[outcome.a] + ' / ' + names[outcome.b] : 'Action pairs · A / B'}{' '}
                  {history.length > 240 && ' · sampled points'}
                </div>
              )}
              {tournament && (
                <div className="brief">
                  <h3>
                    {result && focus
                      ? names[focus] + ' · ' + traced.length + ' appearances'
                      : result
                        ? 'Round robin complete'
                        : 'Round robin'}
                  </h3>
                  <p>
                    {result
                      ? 'Select an entrant to trace matches. Thicker links show larger winning margins.'
                      : 'Each strategy plays itself and every other entrant. Asymmetric games include both seat orders.'}
                  </p>
                </div>
              )}
            </>
          )}
          {!tournament && result && <Scores data={result.data} names={names} />}
        </section>
        {result &&
          (tournament ? (
            <Tournament focus={focus} data={result.data} names={names} />
          ) : (
            <Match
              inspect={inspect}
              outcome={outcome}
              sequence={result.request.sequence}
              data={result.data}
              names={names}
            />
          ))}
      </div>
    </main>
  )
}

export default function App() {
  const [catalog, setCatalog] = useState(null)
  const [gameIndex, setGameIndex] = useState(0)
  const [tournament, setTournament] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all(['games', 'strategies'].map((path) => request(path, controller.signal)))
      .then(([games, strategies]) => setCatalog({ games, strategies }))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [])

  const game = catalog?.games[gameIndex]
  return (
    <>
      <header>
        <strong>
          <img src="./favicon.svg" width="38" alt="" />
          Stratagem
        </strong>
        <nav aria-label="Mode">
          <button aria-pressed={!tournament} onClick={() => setTournament(false)}>
            <Icon name="duel" />
            Head to head
          </button>
          <button aria-pressed={tournament} onClick={() => setTournament(true)}>
            <Icon name="cup" />
            Tournament
          </button>
        </nav>
        <div className="tools">
          <span className="status">{failed ? 'Offline' : game ? 'Connected' : 'Connecting'}</span>
          <a href="/docs" target="_blank" rel="noreferrer">
            API docs <Icon name="external" />
          </a>
        </div>
      </header>
      {failed ? (
        <section className="message" role="alert">
          Unable to load games. Check the API connection.{' '}
          <button onClick={() => location.reload()}>Retry</button>
        </section>
      ) : !game ? (
        <div className="message" role="status">
          <Icon name="orbit" />
          Loading games…
        </div>
      ) : (
        <Experiment
          key={game.id + tournament}
          game={game}
          strategies={catalog.strategies[game.id]}
          tournament={tournament}
          picker={
            <div className="picker">
              <label htmlFor="game">Game</label>
              <span className="index">
                0{gameIndex + 1} / 0{catalog.games.length}
              </span>
              <h1>
                {game.name}
                <Icon name="down" />
                <select
                  id="game"
                  value={gameIndex}
                  onChange={(e) => setGameIndex(Number(e.target.value))}
                >
                  {catalog.games.map((g, i) => (
                    <option key={g.id} value={i}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </h1>
              <p>
                {game.id === 'matching_pennies'
                  ? 'A wins on matching coins. B wins when they differ.'
                  : 'Explore cooperation and defection across repeated rounds.'}
              </p>
            </div>
          }
        />
      )}
    </>
  )
}
