import { required } from './required-value.mjs'
import {
  createPanelMount,
  useScreenComponents,
} from './ui/material-components.mjs'
import { disposeMaterialRoot, showRecruitmentHall } from './ui/mui-runtime.mjs'
import type { RecruitmentHallServices } from './recruitment-hall-session.mjs'

export interface HallPanel {
  readonly panel: HTMLElement
  readonly isOpen: () => boolean
  readonly open: (services: RecruitmentHallServices) => void
  readonly close: () => void
  readonly focusForm: (unitId: number) => boolean
}

export function createHallPanel(root: HTMLElement): HallPanel {
  const panel = document.createElement('section')

  panel.className = 'creature-presentation'
  panel.setAttribute('aria-label', 'Creature overview')
  useScreenComponents(panel)

  const mount = createPanelMount(
    panel,
    required(root.querySelector('.mobile-play'), 'game screen'),
  )

  function open(services: RecruitmentHallServices): void {
    mount.show()
    showRecruitmentHall(panel, services)
    useScreenComponents(panel)
  }

  function isOpen(): boolean {
    return mount.mounted
  }

  function close(): void {
    if (mount.mounted) {
      mount.hide()
      disposeMaterialRoot(panel, false)
    }
  }

  function focusForm(unitId: number): boolean {
    const form = panel.querySelector<HTMLElement>(
      `[data-family-select="${unitId}"]`,
    )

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
