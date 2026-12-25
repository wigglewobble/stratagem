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
          <article data-game={game.id}>
            <div className="game-frame" aria-hidden="true" />
            <div className="game-mark" aria-hidden="true">
              <svg viewBox="0 0 64 48" fill="none" stroke="currentColor" strokeWidth="1.5">
                {game.id === 'matching_pennies' ? (
                  <>
                    <ellipse cx="23" cy="24" rx="16" ry="19" transform="rotate(-25 23 24)" />
                    <ellipse cx="41" cy="24" rx="16" ry="19" transform="rotate(25 41 24)" />
                    <path d="M41 5c16 0 20 23 3 35M23 5C7 5 3 28 20 40" opacity=".55" />
                  </>
                ) : (
                  <>
                    <path d="M30 13 18 5 3 24l15 19 20-25M34 35l12 8 15-19L46 5 26 30" />
                    <path d="M24 17l-6-4-9 11 9 11 20-25M40 31l6 4 9-11-9-11-20 25" opacity=".55" />
                  </>
                )}
              </svg>
            </div>
            <div className="game-copy">
              <small>{game.mixed_nash_equilibrium ? 'Mixed' : 'Pure'} equilibrium</small>
              <h2>{game.name.replace("'", '’')}</h2>
              <p>{description(game)}</p>
            </div>
            <PayoffAtlas game={game} strategies={catalog.strategies[game.id]} />
            <div className="row">
              <a className="primary" href="#simulate" onClick={() => setGameIndex(i)}>
                <Icon name="play" /> Simulate
              </a>
              <a href="#tournament" onClick={() => setTournamentIndex(i)}>
                <Icon name="cup" /> Tournament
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
      <section className="upcoming-games" aria-labelledby="upcoming-title">
        <div>
          <h2 id="upcoming-title">More games coming soon</h2>
          <p>We’re planning new simulations to explore how different rules shape strategic choices.</p>
        </div>
        <svg viewBox="0 -22 440 172" fill="none" aria-hidden="true">
          {['var(--gold)', 'var(--a)'].map((color, i) => (
            <g key={color} stroke={color} transform={i ? 'translate(0 128) scale(1 -1)' : undefined}>
              {Array.from({ length: 17 }, (_, n) => (
                <path
                  key={n}
                  opacity={0.18 + n / 42}
                  d={`M0 64 C130 ${126 - 3 * n} 135 ${-85 + 7 * n} 237 64 S370 ${106 - n * 5} 440 45`}
                />
              ))}
            </g>
          ))}
        </svg>
      </section>
    </main>
  )
}
