import Icon from './Icon'
export function Transport({ replay, expanded, expand }) {
  const { round, end, playing, seek, toggle, speed, setSpeed } = replay
  return (
    <div className="transport" role="group" aria-label="Match playback">
      <div className="live-score" aria-label="Cumulative points at selected round">
        <span className="p0">A {replay.frame.scores[0]}</span> ·{' '}
        <span className="p1">B {replay.frame.scores[1]}</span>
      </div>
      <button
        title="Previous round"
        aria-label="Previous round"
        disabled={!round}
        onClick={() => seek(round - 1)}
      >
        <Icon name="left" />
      </button>
      <button
        className="playback"
        aria-label={playing ? 'Pause' : round === end ? 'Replay match' : round ? 'Resume' : 'Play'}
        onClick={toggle}
      >
        {playing ? <span aria-hidden="true">Ⅱ</span> : <Icon name="play" />}
      </button>
      <button
        title="Next round"
        aria-label="Next round"
        disabled={round === end}
        onClick={() => seek(round + 1)}
      >
        <Icon name="right" />
      </button>
      <label>
        Round{' '}
        <input
          aria-label="Go to round"
          type="number"
          min="0"
          max={end}
          key={round}
          defaultValue={round}
          onBlur={(e) => {
            if (e.target.value && e.target.validity.valid && +e.target.value !== round)
              seek(+e.target.value)
            else e.target.value = round
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.target.blur()
          }}
          onFocus={(e) => {
            replay.pause()
            e.target.select()
          }}
        />{' '}
        / {end}
      </label>
      <input
        className="scrub"
        type="range"
        min="0"
        max={end}
        value={round}
        aria-label="Playback round"
        style={{ '--progress': (round * 100) / end + '%' }}
        onChange={(e) => seek(+e.target.value)}
      />
      <select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(+e.target.value)}>
        {[0.5, 1, 2, 4, 8, 16].map((v) => (
          <option key={v} value={v}>
            {v}×
          </option>
        ))}
      </select>
      <button className="end" onClick={() => seek(end)} disabled={round === end}>
        End
      </button>
      <button
        aria-label="Focus view"
        title={expanded ? 'Exit focus view' : 'Focus view'}
        aria-pressed={expanded}
        className="expand"
        onClick={expand}
      >
        <Icon name="expand" />
      </button>
    </div>
  )
}

export function PlayerInspector({ side, pair, change, names, strategies, replay, recorded, close }) {
  const { frame, round } = replay
  const action = frame.row?.[side ? 'action_b' : 'action_a']
  return (
    <section
      className={'player-inspector p' + side}
      aria-label="Strategy inspection"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
    >
      <div className="row">
        <h2>Player {side ? 'B' : 'A'}</h2>
        <button autoFocus aria-label="Close inspector" onClick={close}>
          ×
        </button>
      </div>
      <label>
        Strategy
        <select
          aria-label="Inspected strategy"
          value={pair[side]}
          onChange={(e) => change(side, e.target.value)}
        >
          {strategies.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <p>
        {pair[side] === 'tit_for_tat'
          ? 'Starts with ' + strategies[0].name + ', then copies the opponent’s last move.'
          : pair[side] === 'random'
            ? 'Chooses an action at random each round.'
            : 'Always plays ' + names[pair[side]] + '.'}
      </p>
      <small>
        Round {round} · {names[recorded]}
      </small>
      <dl>
        {[
          ['Action', names[action] ?? '—'],
          ['Payoff', frame.row?.[side ? 'payoff_b' : 'payoff_a'] ?? '—'],
          ['Points', frame.scores[side]],
          ['Wins', frame.wins[side]],
          ['Win rate', round ? ((100 * frame.wins[side]) / round).toFixed(1) + '%' : '—'],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {recorded !== pair[side] && <p>Run again to apply the new strategy.</p>}
      <button className="primary" type="submit" form="setup">
        Run simulation
      </button>
    </section>
  )
}
