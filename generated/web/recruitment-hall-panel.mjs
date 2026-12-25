import { required } from './required-value.mjs'
import {
  createPanelMount,
  useScreenComponents,
} from './ui/material-components.mjs'
import { disposeMaterialRoot, showRecruitmentHall } from './ui/mui-runtime.mjs'
export function createHallPanel(root) {
  const panel = document.createElement('section')
  panel.className = 'creature-presentation'
  panel.setAttribute('aria-label', 'Creature overview')
  useScreenComponents(panel)
  const mount = createPanelMount(
    panel,
    required(root.querySelector('.mobile-play'), 'game screen'),
  )
  function open(services) {
    mount.show()
    showRecruitmentHall(panel, services)
    useScreenComponents(panel)
  }
  function isOpen() {
    return mount.mounted
  }
  function close() {
    if (mount.mounted) {
      mount.hide()
      disposeMaterialRoot(panel, false)
    }
  }
  function focusForm(unitId) {
    const form = panel.querySelector(`[data-family-select="${unitId}"]`)
    form?.focus({ preventScroll: true })
    return form !== null
  }
  return {
    panel,
    isOpen,
    open,
    close,
    focusForm,
  }
}
