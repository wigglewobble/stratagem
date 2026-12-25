// World coordinates shared by the WebGL scene and the planar fallback.
export const seats = [
  [],
  [[0, 0, 0]],
  [
    [-225, 34, -60],
    [225, -34, 60],
  ],
  [
    [0, 132, -70],
    [-225, -95, 65],
    [225, -95, 65],
  ],
  [
    [-220, 112, -80],
    [192, 126, -50],
    [-192, -126, 50],
    [220, -112, 80],
  ],
]
export const colors = ['#62dacf', '#e9b67a', '#ede3c5', '#df875d']

export function pointsThrough(matches, n) {
  const totals = new Map()
  for (const match of matches.slice(0, n)) {
    for (const side of ['a', 'b']) {
      const id = match['strategy_' + side]
      totals.set(id, (totals.get(id) ?? 0) + match['score_' + side])
    }
  }
  return totals
}

// Opposite seat orders bend in opposite directions. Self-play loops outward.
export function matchCurve(a, b) {
  const [x, y, z] = a
  if (a === b) {
    const sign = x < 0 ? -1 : 1
    return [a, [x + sign * 242, y + 201, z - 70], [x + sign * 242, y - 201, z + 70], a]
  }
  const [u, v, w] = b
  return [a, [(x + u) / 2 + (v - y) * 0.31, (y + v) / 2 - (u - x) * 0.31, (z + w) / 2 + 72], b]
}
export function matchPath(points) {
  const coords = points.map((p) => p.x + ' ' + p.y)
  return 'M' + coords[0] + (points.length === 4 ? 'C' : 'Q') + coords.slice(1).join(' ')
}
