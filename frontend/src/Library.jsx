import { useState } from 'react'
import PayoffAtlas from './PayoffAtlas'
import { Matrix } from './Results'
import { Lesson } from './Lessons'
import Icon from './Icon'

function Study({ game, strategies }) {
  const names = Object.fromEntries(strategies.map((s) => [s.id, s.name]))
  const [cell, setCell] = useState({ i: 0, j: 0, a: game.actions[0], b: game.actions[0] })
  const [preview, setPreview] = useState(null)
  return (
    <div className="study">
      <Matrix
        game={game}
        names={names}
        cell={cell}
        setCell={(value) => setCell(value ?? { i: 0, j: 0, a: game.actions[0], b: game.actions[0] })}
        preview={preview}
        setPreview={setPreview}
      />
      <Lesson game={game} strategies={strategies} names={names} cell={cell} setCell={setCell} />
    </div>
  )
}

export default function Library({ catalog, setGameIndex, setTournamentIndex, description }) {
  const [study, setStudy] = useState(null)
  return (
    <main className="library">
      <div className="page-title">
        <div>
          <small>Strategic studies / {String(catalog.games.length).padStart(2, '0')} games</small>
          <h1>
            Game <em>Library</em>
          </h1>
        </div>
        <p>
          Choose a game to simulate repeated decisions, compare strategies in a tournament, or explore
          the mathematics of a single move.
        </p>
      </div>
      {catalog.games.map((game, i) => (
        <article key={game.id} className={study === i ? 'opened' : ''}>
          <div className="folio">0{i + 1}</div>
          <div className="game-copy">
            <small>{game.mixed_nash_equilibrium ? 'Mixed' : 'Pure'} equilibrium</small>
            <h2>{game.name.replace("'", '’')}</h2>
            <p>{description(game)}</p>
            <button
              aria-expanded={study === i}
              className="study-button"
              onClick={() => setStudy(study === i ? null : i)}
            >
              {study === i ? 'Close lesson' : 'Explore payoffs'} <Icon name="down" />
            </button>
          </div>
          <PayoffAtlas game={game} strategies={catalog.strategies[game.id]} />
          <div className="row">
            <a className="primary" href="#simulate" onClick={() => setGameIndex(i)}>
              Simulate <Icon name="right" />
            </a>
            <a href="#tournament" onClick={() => setTournamentIndex(i)}>
              Tournament <Icon name="external" />
            </a>
          </div>
          {study === i && <Study game={game} strategies={catalog.strategies[game.id]} />}
        </article>
      ))}
    </main>
  )
}
