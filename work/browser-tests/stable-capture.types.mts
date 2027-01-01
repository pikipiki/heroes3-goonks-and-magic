import type { Page } from 'playwright-core'

export interface CapturePage<Image> {
  mouse: Pick<Page['mouse'], 'move'>
  getByTestId(identifier: RegExp): {
    getAttribute(name: string): Promise<string | null>
  }
  screenshot(options?: Parameters<Page['screenshot']>[0]): Promise<Image>
}
