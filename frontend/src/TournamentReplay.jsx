export function TournamentReplay({ data, names, index, choose }) {
  const matches = data.matches
  const n = (index ?? matches.length - 1) + 1
  const totals = new Map()
  for (const m of matches.slice(0, n)) {
    for (const side of ['a', 'b']) {
      const id = m['strategy_' + side]
      totals.set(id, (totals.get(id) ?? 0) + m['score_' + side])
    }
  }
  return (
    <details className="progression">
      <summary>
        Explore match sequence · {n} / {matches.length}
      </summary>
      <input
        type="range"
        aria-label="Inspect match"
        min="1"
        max={matches.length}
        value={n}
        onChange={(e) => choose(+e.target.value - 1)}
      />
      <small>Cumulative points through match {n}</small>
      {[...totals]
        .sort((a, b) => b[1] - a[1])
        .map(([id, score]) => (
          <div className="row" key={id}>
            {names[id]}
            <b>{score}</b>
          </div>
        ))}
    </details>
  )
}
