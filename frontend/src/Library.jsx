import { Fragment, useEffect, useRef, useState } from 'react'
import PayoffAtlas from './PayoffAtlas'
import { Matrix } from './Results'
import { Lesson } from './Lessons'
import Icon from './Icon'

function Study({ game, strategies }) {
  const lesson = useRef(null)
  useEffect(() => {
    lesson.current.scrollIntoView({
      block: 'nearest',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }, [])
  const names = Object.fromEntries(strategies.map((s) => [s.id, s.name]))
  const [cell, setCell] = useState({ i: 0, j: 0, a: game.actions[0], b: game.actions[0] })
  const [preview, setPreview] = useState(null)
  return (
    <div
      ref={lesson}
      className="study"
      id={game.id + '-lesson'}
      role="region"
      aria-label={game.name + ' payoff lesson'}
    >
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
        <h1>Game Library</h1>
        <p>Choose a game to explore its payoffs, simulate a match or run a strategy tournament.</p>
      </div>
      {catalog.games.map((game, i) => (
        <Fragment key={game.id}>
          <article>
            <div className="game-copy">
              <small>{game.mixed_nash_equilibrium ? 'Mixed' : 'Pure'} equilibrium</small>
              <h2>{game.name.replace("'", '’')}</h2>
              <p>{description(game)}</p>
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
            <button
              aria-controls={study === i ? game.id + '-lesson' : undefined}
              aria-expanded={study === i}
              className="study-button"
              onClick={() => setStudy(study === i ? null : i)}
            >
              {study === i ? 'Close lesson' : 'Explore payoffs'} <Icon name="down" />
            </button>
          </article>
          {study === i && <Study game={game} strategies={catalog.strategies[game.id]} />}
        </Fragment>
      ))}
    </main>
  )
}
