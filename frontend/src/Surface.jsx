import { useState } from 'react'
import useUniverse from './useUniverse'
import { seats, colors, matchCurve, matchPath, pointsThrough } from './tournamentLayout'

export default function Surface({
  names,
  entries,
  standings,
  matches = [],
  focus,
  setFocus,
  matchup,
  selectMatch,
}) {
  const [hovered, hover] = useState(null)
  const [over, setOver] = useState(null)
  const active = hovered ?? matchup
  const match = matches[active]
  const selected = entries.indexOf(focus)
  const live = matchup != null && matchup < matches.length - 1
  const totals = live
    ? pointsThrough(matches, matchup + 1)
    : new Map(standings?.map((r) => [r.strategy, r.total_score]))
  const top = Math.max(...totals.values())
  const leaders = entries.map((id) => totals.get(id) === top)
  const connected = entries.map((id) =>
    match ? [match.strategy_a, match.strategy_b].includes(id) : focus === id,
  )
  const { stage, canvas, mode, reset } = useUniverse(
    { leaders, connected, hover: over },
    selected < 0 ? null : selected,
  )
  const planar = ([x, y]) => ({ x: 450 + x, y: 260 - y })
  const anchors = seats[entries.length]
  const positions = anchors.map(planar)
  const max = Math.max(1, ...matches.map((m) => Math.abs(m.score_a - m.score_b)))
  function trace(id) {
    selectMatch(null)
    setFocus(focus === id ? null : id)
  }
  return (
    <div className="network" data-mode={mode}>
      <div className="camera-bar">
        <span>
          {mode === 'space'
            ? 'Drag to orbit · Scroll or pinch to zoom'
            : mode === 'flat'
              ? '2D view'
              : 'Preparing scene…'}
        </span>
        {mode === 'space' && (
          <button onClick={reset} aria-label="Reset tournament camera">
            ↺ Reset
          </button>
        )}
      </div>
      <div
        key={mode === 'flat' ? 'flat' : '3d'}
        className="surface bracket"
        ref={stage}
        data-seats={entries.length}
        tabIndex={0}
        role="group"
        aria-label="Tournament network. Arrow keys rotate, Shift and arrows pan, plus and minus zoom, Home resets."
      >
        <canvas ref={canvas} aria-hidden="true" />
        <svg viewBox="0 0 900 520" aria-hidden="true">
          {matches.map(({ strategy_a, strategy_b, score_a, score_b }, index) => {
            const i = entries.indexOf(strategy_a),
              j = entries.indexOf(strategy_b)
            const d = matchPath(matchCurve(anchors[i], anchors[j]).map(planar))
            const bright =
              active != null
                ? active === index
                : over != null || selected >= 0
                  ? [i, j].includes(over ?? selected)
                  : true
            return (
              <g
                key={index}
                data-from={i}
                data-to={j}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') hover(index)
                }}
                onPointerLeave={() => hover(null)}
                onClick={() => {
                  hover(null)
                  selectMatch(index)
                }}
              >
                <path
                  className="chord"
                  d={d}
                  stroke={score_a === score_b ? '#d4cbbb' : colors[score_a > score_b ? i : j]}
                  strokeWidth={1.6 + (5 * Math.abs(score_a - score_b)) / max}
                  strokeDasharray={live && index > matchup ? '5 8' : undefined}
                  opacity={
                    bright ? (active === index ? 1 : 0.74) : live && index < matchup ? 0.42 : 0.16
                  }
                />
                <path className="match-hit" d={d} stroke="transparent" strokeWidth="22" />
              </g>
            )
          })}
        </svg>
        {entries.map((id, i) => (
          <button
            key={id}
            className="entrant"
            data-body={i}
            data-winner={leaders[i]}
            aria-pressed={selected === i}
            style={{
              '--beam': colors[i],
              left: positions[i].x / 9 + '%',
              top: positions[i].y / 5.2 + '%',
            }}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setOver(i)
            }}
            onPointerLeave={() => setOver(null)}
            onClick={() => trace(id)}
          >
            <span className="sr-only">Trace </span>
            {names[id]}
            <strong>{totals.get(id) ?? (matches.length ? '—' : 'Ready')}</strong>
            {leaders[i] && <small>{live ? 'Lead' : 'Winner'}</small>}
          </button>
        ))}
        {!entries.length && <p>Choose strategies to enter the field.</p>}
      </div>
      <div className="match-detail" role="status">
        {match ? (
          <>
            Match {active + 1} · A {names[match.strategy_a]} {match.score_a} — B{' '}
            {names[match.strategy_b]} {match.score_b}
            {match.score_a === match.score_b
              ? ' · Tie'
              : match.score_a > match.score_b
                ? ' · A wins'
                : ' · B wins'}
            {matchup != null && (
              <button
                aria-label="Close matchup"
                onClick={() => {
                  hover(null)
                  selectMatch(null)
                }}
              >
                ×
              </button>
            )}
          </>
        ) : matches.length ? (
          'Final points · ' +
          entries
            .filter((_, i) => leaders[i])
            .map((id) => names[id])
            .join(' & ') +
          (leaders.filter(Boolean).length > 1 ? ' tied for first' : ' wins')
        ) : (
          entries.length + ' entrants · Run to reveal match links'
        )}
      </div>
    </div>
  )
}
