import type { LaunchOptions, Page } from 'playwright-core'

export declare const stableCaptureArgs: Readonly<
  Record<string, readonly string[]>
>
export declare const hoveredControl: string
export interface CapturePage<Image> {
  mouse: Pick<Page['mouse'], 'move'>
  getByTestId(identifier: RegExp): {
    getAttribute(name: string): Promise<string | null>
  }
  screenshot(options?: Parameters<Page['screenshot']>[0]): Promise<Image>
}

export function launchForCapture<Result>(
  engine: { name(): string; launch(options: LaunchOptions): Result },
  options?: LaunchOptions,
): Result
export function captureWithoutHover<Image>(
  page: CapturePage<Image>,
  options?: Parameters<Page['screenshot']>[0],
  attempts?: number,
): Promise<Image>
