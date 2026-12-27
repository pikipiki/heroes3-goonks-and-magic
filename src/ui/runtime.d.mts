import type { ButtonProps } from '@mui/material/Button'
import type { ReactElement } from 'react'

export declare function renderScreen(host: Element, screen: ReactElement): void
export declare function renderMarkup(host: Element, markup: string): void
export declare function disposeMaterialRoot(
  host: Element,
  restore?: boolean,
): void
export declare function updateScreen(update: () => void): void

export declare function NativeActionButton(props: ButtonProps): ReactElement
