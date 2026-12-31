import type { Page } from 'playwright-core'

export interface GalleryReport {
  readonly samples: number
  readonly images: readonly {
    readonly width: number
    readonly height: number
    readonly alt: string
  }[]
}

export interface GalleryScene {
  readonly page: Page
  readonly errors: string[]
  readonly reports: GalleryReport[]
}
