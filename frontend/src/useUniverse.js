import { useEffect, useRef, useState } from 'react'

export default function useUniverse(model, target) {
  const stage = useRef(null),
    canvas = useRef(null),
    engine = useRef(null)
  const [mode, setMode] = useState('loading')
  useEffect(() => {
    let live = true
    const container = stage.current
    function fallback() {
      if (!live) return
      engine.current?.destroy()
      engine.current = null
      setMode('flat')
    }
    import('./universe3d')
      .then(({ createUniverse }) => {
        if (!live) return
        if (
          !canvas.current.getContext('webgl2', {
            alpha: true,
            antialias: true,
            powerPreference: 'low-power',
          })
        )
          return fallback()
        engine.current = createUniverse(canvas.current, container, fallback)
        setMode('space')
      })
      .catch(fallback)
    return () => {
      live = false
      engine.current?.destroy()
      engine.current = null
    }
  }, [])
  useEffect(() => {
    engine.current?.update(model)
  })
  useEffect(() => {
    if (mode === 'space') engine.current.focus(target)
  }, [mode, target])
  return {
    stage,
    canvas,
    mode,
    reset: () => engine.current?.focus(null),
    center: () => engine.current?.focus(target ?? 6),
  }
}
