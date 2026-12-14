import { useCallback, useState, useSyncExternalStore } from 'react'

export type RenderMode = 'live' | 'still'

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const subscribe = (notify: () => void) => {
  reduced.addEventListener('change', notify)
  return () => reduced.removeEventListener('change', notify)
}

/** `?scene=live` or `?scene=still` overrides detection. */
function detect(): RenderMode {
  const forced = new URLSearchParams(location.search).get('scene')
  if (forced === 'live' || forced === 'still') return forced
  const context = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
  context?.getExtension('WEBGL_lose_context')?.loseContext()
  return context ? 'live' : 'still'
}

export function useRenderMode() {
  const [mode, set] = useState(detect)
  const calm = useSyncExternalStore(subscribe, () => reduced.matches)
  const setMode = useCallback((next: RenderMode) => set(next), [])
  return { mode, calm, setMode }
}
