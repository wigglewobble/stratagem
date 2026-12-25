import { useEffect } from 'react'

export function useAtmosphere() {
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion:no-preference) and (pointer:fine)')
    let frame, active
    function clear() {
      cancelAnimationFrame(frame)
      active?.removeAttribute('data-light')
      active = null
    }
    function move(e) {
      const next = media.matches && e.target.closest('article,.primary,.lesson,.matrix,.sheet,.match')
      if (next !== active) clear()
      if (!next) return
      active = next
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const box = next.getBoundingClientRect()
        next.style.setProperty('--mx', e.clientX - box.left + 'px')
        next.style.setProperty('--my', e.clientY - box.top + 'px')
        next.setAttribute('data-light', '')
      })
    }
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerleave', clear)
    media.addEventListener('change', clear)
    return () => {
      clear()
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', clear)
      media.removeEventListener('change', clear)
    }
  }, [])
}
