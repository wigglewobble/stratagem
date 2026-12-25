import { useEffect, useMemo, useState, useRef } from 'react'
import { Scores, Match, Tournament, Matrix, Frequency } from './Results'
import Duel, { Landscape } from './Duel'
import Surface from './Surface'
import Icon from './Icon'
import { flushSync } from 'react-dom'
import './App.css'
import './motion.css'
import { useReplay } from './useReplay'
import { Transport, PlayerInspector } from './Replay'
import './Universe.css'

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

function Experiment({ game, strategies, tournament, picker, page, visible, pinGame }) {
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
  const [expanded, setExpanded] = useState(false)
  const [player, setPlayer] = useState(null)
  const [matchup, setMatchup] = useState(null)
  const history = result?.data.simulation?.history
  const replay = useReplay(game, history, visible && page === 'simulate')
  const { start, pause } = replay
  const controls = {
    ...replay,
    seek: inspect,
    toggle: () => {
      setCell(null)
      replay.toggle()
    },
  }
  const playerTrigger = useRef(null)
  function openPlayer(i) {
    if (busy) return
    playerTrigger.current = document.activeElement
    pause()
    setPlayer(i)
  }
  function closePlayer() {
    setPlayer(null)
    playerTrigger.current?.focus()
  }
  function change(i, value) {
    pause()
    setPair(pair.map((s, j) => (j === i ? value : s)))
  }
  function inspect(value) {
    replay.seek(value)
    setCell(null)
    setPreview(null)
  }
  function chooseCell(next) {
    pause()
    setPreview(null)
    setCell(next)
  }
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const [highlight, setHighlight] = useState(null)
  const analytics = page === 'analytics'
  const busy = !!run && result?.request !== run && !error

  useEffect(() => {
    if (!run) return
    const controller = new AbortController()
    request(tournament ? 'tournament' : 'simulate', controller.signal, run.body)
      .then((data) => {
        const commit = () => {
          if (!controller.signal.aborted) {
            setResult({ request: run, data })
            start(
              !tournament && run.sequence > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches,
            )
          }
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
  }, [run, tournament, start])

  function submit(event) {
    event.preventDefault()
    if (matchMedia('(max-width:800px)').matches) {
      arena.current.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    }
    if (tournament) pinGame()
    setExpanded(false)
    setError('')
    pause()
    setCell(null)
    setPlayer(null)
    setMatchup(null)
    setFocus(null)
    const next = {
      game: game.id,
      rounds: Number(rounds),
      ...(tournament ? { strategies: selected } : { strategy_a: pair[0], strategy_b: pair[1] }),
    }
    setRun({ body: next, repeat: !!result, sequence: (run?.sequence ?? 0) + 1 })
  }

  useEffect(() => {
    function clearInspection() {
      setPreview(null)
      setExpanded(false)
      pause()
      setPlayer(null)
    }
    window.addEventListener('hashchange', clearInspection)
    return () => window.removeEventListener('hashchange', clearInspection)
  }, [pause])
  if (!visible) return null
  const traced = result?.data.matches?.filter((m) => m.strategy_a === focus || m.strategy_b === focus)

  const outcome = preview ?? cell
  function selectNode(index) {
    const i = Math.floor(index / 2),
      j = index % 2
    chooseCell(cell?.i === i && cell.j === j ? null : { i, j, a: game.actions[i], b: game.actions[j] })
  }
  return (
    <main
      key={page}
      className={page}
      data-expanded={expanded}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && player === null) setExpanded(false)
      }}
    >
      {analytics && (
        <div className="page-title">
          <small>Match analytics</small>
          <h1>{game.name.replace("'", '’')}</h1>
          <a href="#simulate">
            Back to simulation <Icon name="right" />
          </a>
        </div>
      )}
      {!analytics && (
        <form
          id="setup"
          hidden={player !== null}
          onSubmit={submit}
          aria-label={tournament ? 'Tournament setup' : 'Match setup'}
        >
          <small>{tournament ? 'Tournament setup' : 'Strategic simulation'}</small>
          {picker}
          {tournament && <Landscape reverse={game.id === 'matching_pennies'} />}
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
                  <span className={'p' + i}>Player {i ? 'B' : 'A'}</span>
                  <select
                    aria-label={i ? 'Player B' : 'Player A'}
                    value={value}
                    onChange={(e) => change(i, e.target.value)}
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
                onClick={() => {
                  pause()
                  setPair([pair[1], pair[0]])
                }}
              >
                <Icon name="swap" />
              </button>
            )}
            <label htmlFor="rounds" className="round-label">
              Rounds<span className="sr-only"> per match</span>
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
                onInvalid={(event) => {
                  if (player === null && !expanded) return
                  event.preventDefault()
                  const input = event.currentTarget
                  setPlayer(null)
                  setExpanded(false)
                  requestAnimationFrame(() => input.reportValidity())
                }}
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
          {!tournament && <p className="run-help">Run a match, then replay each round.</p>}
        </form>
      )}
      {player !== null && result && (
        <PlayerInspector
          side={player}
          key={player}
          replay={replay}
          recorded={result.data[player ? 'strategy_b' : 'strategy_a']}
          pair={pair}
          change={change}
          names={names}
          strategies={strategies}
          close={closePlayer}
        />
      )}
      <Matrix
        replay={replay}
        game={game}
        names={names}
        history={history}
        cell={cell}
        setCell={chooseCell}
        preview={preview}
        setPreview={setPreview}
        inspected={replay.round}
        analytics={analytics}
      />
      <div className="results" aria-busy={busy}>
        {(!analytics || !result) && (
          <section ref={arena} className="arena" aria-label={game.name}>
            {!tournament && <div className="compact-name">{game.name.replace("'", '’')}</div>}
            <div className="row">
              <h2>{tournament ? 'Tournament network' : 'Strategic interaction'}</h2>
              <span className="sr-only" data-error={!!error} role="status">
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
                {tournament ? (
                  <Surface
                    names={names}
                    entries={result?.request.body.strategies ?? selected}
                    focus={focus}
                    setFocus={setFocus}
                    matches={result?.data.matches}
                    standings={result?.data.leaderboard}
                    matchup={matchup}
                    selectMatch={setMatchup}
                  />
                ) : (
                  <Duel
                    key={result.request.sequence}
                    names={names}
                    replay={controls}
                    pair={pair}
                    recorded={[result.data.strategy_a, result.data.strategy_b]}
                    openPlayer={openPlayer}
                    cell={cell}
                    preview={preview}
                    select={selectNode}
                  />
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
                        ? 'Select a link to inspect a match or an entrant to trace opponents. Thicker links indicate larger margins.'
                        : 'Each strategy plays itself and every other entrant. Asymmetric games include both seat orders.'}
                    </p>
                  </div>
                )}
              </>
            )}
          </section>
        )}
        {!tournament && result && (
          <>
            {!analytics && (
              <Transport
                replay={controls}
                expanded={expanded}
                expand={() => {
                  setExpanded(!expanded)
                  window.scrollTo(0, 0)
                }}
              />
            )}
            <section className="score-panel">
              <div className="row">
                <h2>Match results</h2>
                <small>Final</small>
              </div>
              <Scores data={result.data} names={names} />
              {!analytics && (
                <a href="#analytics">
                  View analytics <Icon name="right" />
                </a>
              )}
            </section>
            {analytics && (
              <Frequency
                history={history}
                outcomes={replay.outcomes}
                names={names}
                game={game}
                outcome={outcome}
                select={selectNode}
              />
            )}
          </>
        )}
        {result &&
          (tournament ? (
            <Tournament
              matchup={matchup}
              selectMatch={(i) => {
                setMatchup(i)
                arena.current?.scrollIntoView({ block: 'center' })
              }}
              focus={focus}
              data={result.data}
              names={names}
            />
          ) : (
            <Match
              analytics={analytics}
              highlight={highlight}
              setHighlight={setHighlight}
              inspect={inspect}
              replay={replay}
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
  const [simulationIndex, setSimulationIndex] = useState(0)
  const [chosenTournament, setTournamentIndex] = useState(null)
  const tournamentIndex = chosenTournament ?? simulationIndex
  const [page, setPage] = useState(currentPage)
  const [opened, setOpened] = useState(() => [currentPage()])
  const gameIndex = page === 'tournament' ? tournamentIndex : simulationIndex
  function setGameIndex(i) {
    if (page === 'tournament') setTournamentIndex(i)
    else setSimulationIndex(i)
  }
  useEffect(() => {
    const change = () => {
      const next = currentPage()
      setOpened((pages) => (pages.includes(next) ? pages : [...pages, next]))
      setPage(next)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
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
        <a className="brand" href="#simulate">
          <img src="./favicon.svg" width="40" alt="" />
          <span>
            Stratagem<small>Game theory lab</small>
          </span>
        </a>
        <nav aria-label="Workspace">
          {pages.map((id) => (
            <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}>
              <Icon
                name={{ simulate: 'orbit', tournament: 'cup', analytics: 'chart', library: 'book' }[id]}
              />
              {id}
            </a>
          ))}
        </nav>
        <span className="status">{failed ? 'Offline' : game ? 'Engine online' : 'Connecting'}</span>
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
        <>
          {[false, true].map((tournament) => {
            if (
              tournament
                ? !opened.includes('tournament')
                : !opened.some((p) => p === 'simulate' || p === 'analytics')
            )
              return null
            const gameIndex = tournament ? tournamentIndex : simulationIndex
            const game = catalog.games[gameIndex]
            return (
              <Experiment
                key={game.id + tournament}
                game={game}
                strategies={catalog.strategies[game.id]}
                tournament={tournament}
                page={page}
                pinGame={() => setTournamentIndex(gameIndex)}
                visible={page !== 'library' && (page === 'tournament') === tournament}
                picker={
                  <div className="picker">
                    <h1>
                      {game.name.replace("'", '’')}
                      <Icon name="down" />
                      <select
                        aria-label="Game"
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
                    <p>{description(game)}</p>
                  </div>
                }
              />
            )
          })}
          {page === 'library' && (
            <main className="library">
              <div className="page-title">
                <small>Strategy collection</small>
                <h1>Game library</h1>
              </div>
              {catalog.games.map((g, i) => (
                <article key={g.id}>
                  <small>Game 0{i + 1}</small>
                  <Landscape reverse={i === 1} />
                  <h2>{g.name.replace("'", '’')}</h2>
                  <p>{description(g)}</p>
                  <dl>
                    <div>
                      <dt>Actions</dt>
                      <dd>
                        {catalog.strategies[g.id]
                          .filter((s) => g.actions.includes(s.id))
                          .map((s) => s.name)
                          .join(' / ')}
                      </dd>
                    </div>
                    <div>
                      <dt>Equilibrium</dt>
                      <dd>{g.mixed_nash_equilibrium ? 'Mixed strategy' : 'Pure strategy'}</dd>
                    </div>
                  </dl>
                  <div className="row">
                    <a className="primary" href="#simulate" onClick={() => setGameIndex(i)}>
                      Simulate <Icon name="right" />
                    </a>
                    <a href="#tournament" onClick={() => setTournamentIndex(i)}>
                      Tournament <Icon name="external" />
                    </a>
                  </div>
                </article>
              ))}
            </main>
          )}
          <footer>
            <Guide strategies={catalog.strategies[game.id]} />
            <a href="/docs" target="_blank" rel="noreferrer">
              API docs <Icon name="external" />
            </a>
          </footer>
        </>
      )}
    </>
  )
}

const pages = ['simulate', 'tournament', 'analytics', 'library']
function currentPage() {
  const page = location.hash.slice(1)
  return pages.includes(page) ? page : 'simulate'
}
function description(game) {
  return game.id === 'matching_pennies'
    ? 'A wins when coins match. B wins when they differ.'
    : 'Two players. Cooperate or defect across repeated rounds.'
}
