import { detachMaterialPanel } from './mui-runtime.mjs'
import { useModalBoundary } from './modal-boundary.mjs'

export interface PanelMount {
  readonly mounted: boolean
  readonly show: () => void
  readonly hide: () => void
  readonly toggle: (visible: boolean) => void
}

export function createPanelMount(
  panel: HTMLElement,
  container: Element,
): PanelMount {
  const place = document.createComment('panel')
  let mounted = false
  if (container.contains(panel)) panel.before(place)
  else container.append(place)

  detachMaterialPanel(panel, container)

  function show() {
    if (mounted) return

    mounted = true
    place.after(panel)
  }

  function hide() {
    if (!mounted) return

    mounted = false
    useModalBoundary(panel)?.setOpen(false)
    detachMaterialPanel(panel, container)
  }

  return {
    get mounted() {
      return mounted
    },
    show,
    hide,
    toggle(visible: boolean) {
      if (visible) show()
      else hide()
    },
  }
}
