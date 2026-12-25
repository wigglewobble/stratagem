import { useCallback, useEffect, useMemo, useState } from 'react'

// Index the returned match once. Seeking never re-simulates a random move.
export function indexHistory(game, history) {
  const outcomes = game.actions.flatMap((a, i) =>
    game.actions.map((b, j) => ({
      a,
      b,
      i,
      j,
      payoff: game.payoffs[i][j],
      rounds: [],
      nash: game.pure_nash_equilibria.some(([x, y]) => a === x && b === y),
    })),
  )
  const frames = [{ round: 0, scores: [0, 0], wins: [0, 0], counts: [0, 0, 0, 0], index: -1 }]
  for (const row of history) {
    const index = game.actions.indexOf(row.action_a) * 2 + game.actions.indexOf(row.action_b)
    outcomes[index].rounds.push(row.round)
    const previous = frames.at(-1)
    const counts = previous.counts.slice()
    counts[index]++
    const { payoff_a: a, payoff_b: b } = row
    frames.push({
      round: row.round,
      row,
      index,
      counts,
      scores: [previous.scores[0] + a, previous.scores[1] + b],
      wins: [previous.wins[0] + Number(a > b), previous.wins[1] + Number(b > a)],
    })
  }
  return { frames, outcomes }
}

export function useReplay(game, history, enabled) {
  const timeline = useMemo(() => history && indexHistory(game, history), [game, history])
  const end = history?.length ?? 0
  const [cursor, setCursor] = useState(null)
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(1)
  const round = Math.min(end, cursor ?? end)
  const playing = enabled && running && round < end
  function seek(n) {
    setRunning(false)
    setCursor(Math.max(0, Math.min(n, end)))
  }
  const start = useCallback((auto) => {
    setCursor(auto ? 1 : null)
    setRunning(auto)
  }, [])
  const pause = useCallback(() => setRunning(false), [])
  function toggle() {
    if (round === end) setCursor(0)
    setRunning(!playing)
  }
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => setCursor(Math.min(end, round + 1)), 500 / speed)
    return () => clearTimeout(timer)
  }, [playing, speed, round, end])
  return {
    frames: timeline?.frames,
    frame: timeline?.frames[round],
    outcomes: timeline?.outcomes,
    round,
    end,
    playing,
    speed,
    setSpeed,
    start,
    toggle,
    seek,
    pause,
  }
}
