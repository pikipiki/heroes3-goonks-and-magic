import type { Buffer } from 'node:buffer'
import type { Page } from 'playwright'

export interface MenuBoundary {
  commands: readonly (readonly unknown[])[]
  resume(): void
}

export interface ListOptions {
  focusedLists: boolean
}

export interface MenuOptions {
  locale: 'fr' | 'en'
  menuState?: string
}

export type Capture = () => Promise<Buffer>
export type ConfiguredPage = Omit<Page, 'viewportSize'> & {
  viewportSize(): Parameters<Page['setViewportSize']>[0]
}
