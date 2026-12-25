import { fortPreviewSources } from './creature-preview-source.mjs'
import { paintPreview } from './creature-view-paint.mjs'
import { creaturePreviews } from './engine/engine-pictures.mjs'
const PASSIVE = { capture: true, passive: true }
const REFRESHING_EVENTS = ['scroll', 'pointerup', 'click', 'focusin']
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
export function createHallPictures(panel) {
  const canvases = new Set()
  const reducedMotion = matchMedia(REDUCED_MOTION)
  let state = {}
  let iconsDirty = true
  function refresh() {
    iconsDirty = true
  }
  function attach(canvas) {
    function detach() {
      canvases.delete(canvas)
      canvas.width = 0
      canvas.height = 0
    }
    canvases.add(canvas)
    refresh()
    return detach
  }
  function receive(frame) {
    state = {
      ...frame,
      previewUnits: fortPreviewSources(
        frame.previewUnits,
        creaturePreviews().rects,
      ),
    }
    refresh()
  }
  function paint(source) {
    const frame = {
      source,
      state,
      iconsDirty,
      clip: panel.querySelector('.hall-families')?.getBoundingClientRect(),
      variants: (state.fortFamilies ?? []).flatMap(({ variants }) => variants),
      reducedMotion: reducedMotion.matches,
    }
    let isComplete = true
    for (const canvas of canvases) {
      isComplete = paintPreview(canvas, frame) && isComplete
    }
    if (isComplete) {
      iconsDirty = false
    }
  }
  for (const name of REFRESHING_EVENTS) {
    panel.addEventListener(name, refresh, PASSIVE)
  }
  window.addEventListener('resize', refresh, { passive: true })
  return { attach, refresh, receive, paint }
}
