import type { RecruitmentHallServices } from './recruitment-hall-session.types.mjs'

export interface HallPanel {
  readonly panel: HTMLElement
  readonly isOpen: () => boolean
  readonly open: (services: RecruitmentHallServices) => void
  readonly close: () => void
  readonly focusForm: (unitId: number) => boolean
}
