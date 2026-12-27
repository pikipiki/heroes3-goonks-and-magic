import type { ButtonProps } from '@mui/material/Button'
import type { ReactElement, ReactNode } from 'react'

export declare function renderScreen(host: Element, screen: ReactElement): void
export declare function renderNativeSnapshot(
  host: Element,
  screen: ReactElement,
): void
export declare function disposeMaterialRoot(
  host: Element,
  restore?: boolean,
): void
export declare function updateScreen(update: () => void): void

export declare function NativeButton(options: {
  readonly component: typeof import('@mui/material/Button').default
  readonly props: ButtonProps
  readonly children: readonly ReactNode[]
}): ReactElement

export declare function renderMaterialNodes(
  host: Element,
  nodes: readonly Node[],
  options?: { readonly stable?: boolean },
): void
