import { Button } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { RecruitAdviceTriggerProps } from './RecruitAdviceTrigger.types'

const ICON_EDGE = 18
const ICON_CENTER = 12
const ICON_OUTLINE_RADIUS = 9.5
const ICON_DOT_HEIGHT = 7.5
const ICON_DOT_RADIUS = 1.4
const ICON_STEM_WIDTH = 2.2

export function RecruitAdviceTrigger({
  label,
  title,
  verdict,
}: RecruitAdviceTriggerProps): ReactElement {
  return (
    <Button
      type="button"
      variant="outlined"
      className="exchange-advice-trigger"
      data-creature-advice
      data-mui-component="Button"
      data-verdict={verdict}
      aria-label={label}
      title={title}
    >
      <svg
        className="exchange-advice-trigger__icon"
        viewBox="0 0 24 24"
        width={ICON_EDGE}
        height={ICON_EDGE}
        aria-hidden="true"
        focusable="false"
      >
        <circle
          cx={ICON_CENTER}
          cy={ICON_CENTER}
          r={ICON_OUTLINE_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
        <circle
          cx={ICON_CENTER}
          cy={ICON_DOT_HEIGHT}
          r={ICON_DOT_RADIUS}
          fill="currentColor"
        />
        <path
          d="M12 11v6"
          stroke="currentColor"
          strokeWidth={ICON_STEM_WIDTH}
          strokeLinecap="round"
        />
      </svg>
    </Button>
  )
}
