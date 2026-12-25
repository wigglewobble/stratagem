const paths = {
  expand: 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  orbit: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 3c-6 5-6 13 0 18 6-5 6-13 0-18M3 12h18',
  cube: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7 5l10 5',
  diamond: 'M12 2 3 12l9 10 9-10zM3 12l9 3 9-3-9-3zM12 2v20',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  swap: 'M3 8h17l-4-4M21 16H4l4 4',
  duel: 'M3 3l4 1 12 13-2 2L4 7zM14 20l6-6m-2 4 3 3M14 8l4-4 3-1-1 4-4 4M4 14l6 6m-7 1 7-7',
  cup: 'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2q0 5 5 5m9-7h4v2q0 5-5 5m-4 2v6m-5 1h10',
  controls:
    'M3 6h4m4 0h10M3 17h10m4 0h4M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 11a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  external: 'M5 19 19 5M6 5h13v13',
  down: 'M5 9l7 7 7-7',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.3',
  play: 'M6 4v16l13-8z',
  matrix: 'M3 3h18v18H3zM3 12h18M12 3v18',
  chart: 'M3 3v18h18M7 15l5-6 4 3 5-7',
  history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2',
  export: 'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
}

export default function Icon({ name }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      stroke="currentColor"
      fill={name === 'play' ? 'currentColor' : 'none'}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}