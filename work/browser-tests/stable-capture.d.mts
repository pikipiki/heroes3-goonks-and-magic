import type { Browser, BrowserType, LaunchOptions, Page } from 'playwright-core'

export declare const stableCaptureArgs: Readonly<
  Record<string, readonly string[]>
>
export declare const hoveredControl: string
export function launchForCapture(
  engine: BrowserType,
  options?: LaunchOptions,
): Promise<Browser>
export function captureWithoutHover(
  page: Page,
  options: Parameters<Page['screenshot']>[0],
  attempts?: number,
): Promise<Buffer>
