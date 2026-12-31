import type { Page } from 'playwright-core'

export interface MenuState {
  readonly mode?: string
  readonly turn?: boolean
  readonly maps?: readonly { readonly file: string }[]
  readonly resources?: unknown
}

export interface MenuGame {
  readonly page: Page
  state(): MenuState
  reach(
    label: string,
    accepted: (state: MenuState) => boolean | undefined,
  ): Promise<MenuState>
  settle(): Promise<void>
  finish(): void
  close(): Promise<void>
}
