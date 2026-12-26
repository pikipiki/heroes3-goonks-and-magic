import type { MouseEventHandler, PointerEventHandler } from 'react'

export interface MenuPressHandlers {
  readonly onPointerDownCapture: PointerEventHandler<HTMLElement>
  readonly onClickCapture: MouseEventHandler<HTMLElement>
}

export declare function useMenuPressAfterOpeningTouch(): MenuPressHandlers
