import type { RefCallback, RefObject } from 'react'

export interface TitleFocus {
  readonly titleRef: RefObject<HTMLHeadingElement | null>
  readonly guardFocus: RefCallback<HTMLElement>
}
