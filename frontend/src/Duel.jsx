import useUniverse from './useUniverse'
import { memo, useId, useState } from 'react'

// A low-discrepancy spherical mesh projected onto the front hemisphere.

const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
const rad = Math.PI * 2
const fract = (n) => n - Math.floor(n)
const noise = (i) => fract(Math.sin(i * 452.82 + 9) * 43875.73)
const fixed = (n) => n.toFixed(2)
const mesh = list(126, (i) => {
  const z = (i + 0.5) / 126
  const r = 100 * Math.sqrt(1 - z * z)
  const t = (i + noise(i) * 0.36) * 2.399963
  return [r * Math.cos(t), r * Math.sin(t), 100 * z]
})
const edges = mesh
  .map(([x, y, z], i) =>
    mesh
      .slice(i + 1)
      .map(([u, v, w]) =>
        Math.hypot(x - u, y - v, z - w) < 32
          ? 'M' + fixed(x) + ' ' + fixed(y) + 'L' + fixed(u) + ' ' + fixed(v)
          : '',
      )
      .join(''),
  )
  .join('')

const Sphere = memo(function Sphere() {
  const id = useId()
  return (
    <g>
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#000" />
          <stop offset=".65" stopColor="currentColor" stopOpacity=".035" />
          <stop offset=".88" stopColor="currentColor" stopOpacity=".11" />
          <stop offset=".985" stopColor="currentColor" stopOpacity=".38" />
          <stop offset="1" stopColor="#fff" stopOpacity=".83" />
        </radialGradient>
      </defs>
      <circle r="100" fill={'url(#' + id + ')'} stroke="currentColor" strokeWidth="1.3" />
      <g stroke="currentColor" fill="none">
        <path d={edges} opacity=".34" strokeWidth=".85" />
        <path d={edges} opacity=".09" strokeWidth=".6" transform="scale(-1 1)" />
        {list(5, (i) => (
          <ellipse
            key={i}
            rx="100"
            ry={67 + i * 6}
            transform={'rotate(' + i * 38 + ')'}
            opacity=".25"
            strokeWidth=".55"
          />
        ))}
        <circle r="99" strokeDasharray="50 84 16 125" strokeWidth="2.2" className="radiant" />
      </g>
      {mesh.map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={i % 7 === 0 ? 2.25 : 1.1}
          fill={i % 7 ? 'currentColor' : 'white'}
          opacity={i % 7 ? 0.6 : 1}
        />
      ))}
      {[2, 10, 14, 32, 56, 69].map((i) => (
        <g key={i} transform={'translate(' + mesh[i].slice(0, 2).join(' ') + ')'}>
          <circle r="6" filter="url(#blur)" fill="currentColor" />
          <path d="M-13 0H13M0 -5V5" stroke="white" strokeWidth=".5" />
          <circle r="2.3" fill="white" className="radiant" />
        </g>
      ))}
    </g>
  )
})

const nodes = [
  [450, 56],
  [666, 113],
  [234, 407],
  [450, 464],
]
const players = [
  [163, 211],
  [737, 309],
]
const colors = ['#6bf0c2', '#ffb35e', '#eda674', '#e4ece5']
const position = ([x, y]) => ({ left: x / 9 + '%', top: y / 5.2 + '%' })
const strategyRing = {
  tit_for_tat: '1 0',
  random: '2 7',
  cooperate: '18 5',
  defect: '30 4 3 4',
  heads: '18 5',
  tails: '30 4 3 4',
}

const Background = memo(function Background() {
  return (
    <g>
      <defs>
        <filter id="blur" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3.4" />
        </filter>
        <linearGradient id="meridian">
          <stop stopColor="var(--a)" />
          <stop offset=".5" stopColor="#ffe9bb" />
          <stop offset="1" stopColor="var(--b)" />
        </linearGradient>
        {['#02f0d9', '#ff921c', '#f6d285'].map((c, i) => (
          <radialGradient key={i} id={'light' + i}>
            <stop stopColor={c} stopOpacity=".16" />
            <stop offset=".55" stopColor={c} stopOpacity=".17" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <ellipse
        cx="450"
        cy="260"
        rx="365"
        ry="204"
        fill="none"
        stroke="url(#meridian)"
        opacity=".36"
        transform="rotate(9 450 260)"
      />
      {list(300, (i) => {
        const t = noise(i) * rad,
          r = 110 + noise(i + 41) ** 2 * 310
        return (
          <circle
            key={i}
            cx={450 + r * Math.cos(t)}
            cy={260 + r * 0.58 * Math.sin(t)}
            r={i % 19 ? 0.85 : 1.7}
            fill={i % 2 ? '#ffdb92' : '#fffcf3'}
            opacity={noise(i + 11) * 0.55}
          />
        )
      })}
      <g transform="translate(450 260)" color="#fbd692">
        <circle r="159" fill="url(#light2)" />
        <g transform="scale(.85)">
          <Sphere />
        </g>
      </g>
    </g>
  )
})

const Planet = memo(function Planet({ side, strategy }) {
  return (
    <g transform={'translate(' + players[side].join(' ') + ')'} color={side ? '#ffa23e' : '#29e6d8'}>
      <circle r="161" fill={'url(#light' + side + ')'} />
      <g transform={'rotate(' + (side ? 146 : 0) + ') scale(.83)'}>
        <Sphere />
      </g>
      <g transform={'rotate(' + (side ? -9 : 10) + ')'} stroke="currentColor" fill="none">
        <ellipse rx="137" ry="21" opacity=".44" />
        <ellipse
          rx="129"
          ry="19"
          strokeWidth="2.6"
          className="radiant"
          strokeDasharray={strategyRing[strategy]}
        />
        {strategy === 'tit_for_tat' && <ellipse rx="122" ry="16" strokeWidth="1.5" />}
      </g>
    </g>
  )
})

function Link({ d, color, id, show, active, width = 2, flow }) {
  return (
    <g
      className="connection"
      color={color}
      fill="none"
      onPointerEnter={() => show(id)}
      onPointerLeave={() => show(null)}
    >
      <path
        d={d}
        stroke="currentColor"
        opacity={active ? 0.84 : 0.31}
        strokeWidth={width}
        className={active ? 'radiant' : ''}
      />
      {
        <path
          d={d}
          stroke="#fff4d7"
          opacity={active ? 0.9 : 0}
          strokeDasharray="5 24"
          className={flow ? 'flow' : ''}
          strokeWidth="2"
        />
      }
      <path d={d} stroke="transparent" strokeWidth="20" pointerEvents="stroke" />
    </g>
  )
}

export default function Duel({
  player,
  names,
  pair,
  recorded,
  replay,
  cell,
  preview,
  select,
  openPlayer,
}) {
  const [hover, setHover] = useState(null)
  const { frame, round, end, playing, outcomes } = replay
  const current = preview ?? cell
  const active = current ? current.i * 2 + current.j : frame.index
  const target = player !== null ? 4 + player : cell ? 2 * cell.i + cell.j : null
  const hovered = hover === 'A' ? 4 : hover === 'B' ? 5 : typeof hover === 'number' ? hover : null
  const { stage, canvas, mode, reset, center } = useUniverse(
    { active, hover: hovered, outcomes, end, pair, playing },
    target,
  )
  const row = frame.row
  const pending = pair.some((s, i) => s !== recorded[i])
  const describe = (o) =>
    names[o.a] +
    ' / ' +
    names[o.b] +
    ' · ' +
    o.rounds.length +
    ' of ' +
    end +
    ' rounds · Payoff ' +
    o.payoff.join(', ')
  const action = (i) => names[row?.[i ? 'action_b' : 'action_a']] ?? 'Ready'
  function explanation() {
    if (typeof hover === 'number') return describe(outcomes[hover])
    if (hover === 'orbit') return 'Match progress · Round ' + round + ' of ' + end
    if (hover) {
      const i = hover === 'A' ? 0 : 1
      return (
        'Player ' +
        hover +
        ' · ' +
        names[recorded[i]] +
        ' · ' +
        action(i) +
        (row ? ' · ' + [row.payoff_a, row.payoff_b][i] + ' pts' : '')
      )
    }
    if (current) return describe(outcomes[active])
    if (pending)
      return (
        'Recorded match · ' +
        names[recorded[0]] +
        ' vs ' +
        names[recorded[1]] +
        '. Run again to apply changes.'
      )
    if (playing && row)
      return (
        'Round ' +
        round +
        ' · ' +
        action(0) +
        ' / ' +
        action(1) +
        ' · ' +
        frame.counts[frame.index] +
        ' occurrences so far'
      )
    return 'Select a player or outcome · Larger halos mean more rounds in the full match · Points (A, B)'
  }
  return (
    <div className="system" data-mode={mode}>
      <div className="camera-bar">
        <span>
          {mode === 'space'
            ? matchMedia('(pointer:coarse)').matches
              ? 'Drag to orbit · Pinch to zoom · Two fingers to pan'
              : 'Drag to orbit · Scroll to zoom · Shift-drag to pan'
            : mode === 'flat'
              ? '2D view · Select an object'
              : 'Preparing 3D view…'}
        </span>
        {mode === 'space' && (
          <>
            <button onClick={center} title="Focus selection" aria-label="Focus selection">
              ◎
            </button>
            <button onClick={reset} title="Home" aria-label="Reset camera">
              ↺ Reset
            </button>
          </>
        )}
      </div>
      <div
        key={mode === 'flat' ? 'flat' : 'webgl'}
        ref={stage}
        className="surface universe"
        tabIndex={0}
        role="group"
        aria-label="Strategic universe. Use arrows to orbit, Shift and arrows to pan, plus and minus to zoom, Home to reset."
      >
        <canvas ref={canvas} aria-hidden="true" />
        <svg viewBox="0 0 900 520" aria-hidden="true">
          {mode !== 'space' && <Background />}
          {nodes.map(([x, y], i) => {
            const o = outcomes[i]
            return (
              <Link
                key={i}
                d={`M450 260 Q${450 + (x - 450) * 0.26 + (i === 0 ? -45 : i === 3 ? 45 : 0)} ${y} ${x} ${y}`}
                color={colors[i]}
                id={i}
                show={setHover}
                active={hovered === null ? active === i : hovered === i}
                width={1 + (4 * o.rounds.length) / end}
                flow={playing && frame.index === i}
              />
            )
          })}
          {players.map(([x, y], i) => {
            const d = `M${x} ${y} Q${(450 + x) / 2} ${y} 450 260`
            const color = i ? 'var(--b)' : 'var(--a)'
            return (
              <g key={i}>
                {mode !== 'space' && <Planet side={i} strategy={pair[i]} />}
                <Link
                  d={d}
                  color={color}
                  active={hovered === null ? !!row : hovered === 4 + i}
                  show={setHover}
                  width={3}
                  flow={playing}
                  id={i ? 'B' : 'A'}
                />
              </g>
            )
          })}
        </svg>
        {players.map((pos, i) => (
          <button
            key={i}
            style={position(pos)}
            data-body={4 + i}
            className={'planet p' + i}
            onPointerEnter={() => setHover(i ? 'B' : 'A')}
            onPointerLeave={() => setHover(null)}
            aria-label={'Inspect player ' + (i ? 'B' : 'A') + ', ' + names[pair[i]]}
            onClick={() => openPlayer(i)}
          >
            <strong>{i ? 'B' : 'A'}</strong>
            {names[pair[i]]}
            <span>{pair[i] !== recorded[i] ? 'Next run' : action(i)}</span>
          </button>
        ))}
        {nodes.map((pos, i) => {
          const o = outcomes[i]
          return (
            <button
              key={i}
              data-body={i}
              className="satellite beacon"
              style={{ ...position(pos), '--beam': colors[i] }}
              data-lit={active === i}
              data-nash={o.nash}
              aria-pressed={cell?.i === o.i && cell.j === o.j}
              aria-label={
                names[o.a] +
                ' / ' +
                names[o.b] +
                ', ' +
                o.rounds.length +
                ' rounds, payoff ' +
                o.payoff.join(', ') +
                (o.nash ? ', equilibrium' : '')
              }
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              onClick={() => {
                setHover(null)
                select(i)
              }}
            >
              {names[o.a][0]} / {names[o.b][0]}
              <b>{((100 * o.rounds.length) / end).toFixed(1)}%</b>
              <span className="sr-only">{o.rounds.length}</span>
              <em>{o.payoff.join(', ')}</em>
            </button>
          )
        })}
        <button
          data-body="6"
          className="nucleus"
          title={playing ? 'Pause' : 'Play rounds'}
          aria-label={playing ? 'Pause replay' : 'Play rounds'}
          onClick={replay.toggle}
        >
          <small>Round {round}</small>
          <strong>{row ? action(0)[0] + ' / ' + action(1)[0] : 'Start'}</strong>
          <span>{row ? row.payoff_a + ', ' + row.payoff_b : '—'}</span>
        </button>
      </div>
      <div className="explain">{explanation()}</div>
    </div>
  )
}

export const Landscape = memo(function Landscape({ reverse }) {
  const id = useId()
  const point = (i, j) => {
    const u = i / 56,
      v = j / 18
    const x = 320 * u + 48 * v - 24
    const hill = (a, b, s) => Math.exp(-((u - a) ** 2 + (v - b) ** 2 * 0.13) / s)
    const y =
      56 +
      16 * v -
      48 * hill(reverse ? 0.31 : 0.66, 0.39, 0.019) -
      21 * hill(reverse ? 0.66 : 0.28, 0.6, 0.023)
    return fixed(x) + ',' + fixed(y)
  }
  return (
    <svg viewBox="0 0 320 80" className="landscape" aria-hidden="true">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x2="320">
          <stop stopColor="#71cece" stopOpacity="0" />
          <stop offset=".3" stopColor="#a1e4df" />
          <stop offset=".65" stopColor="#ffc986" />
          <stop offset="1" stopColor="#f99338" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g stroke={'url(#' + id + ')'} fill="none" strokeWidth=".55">
        {list(19, (j) => (
          <polyline key={j} points={list(57, (i) => point(i, j)).join(' ')} opacity=".65" />
        ))}
        {list(57, (i) => (
          <polyline key={i} points={list(19, (j) => point(i, j)).join(' ')} opacity=".55" />
        ))}
      </g>
    </svg>
  )
})
