import type { Page } from 'playwright'
import type { MatrixCase, MatrixState } from './material-screen-cases.mjs'

export interface FocusEntry {
  readonly region: 'navigation' | 'calendar' | 'top bar' | 'screen'
  readonly name: string
  readonly reach:
    'measuring' | 'removed' | 'scrolled away' | 'clear' | 'covered'
}

type ShellCommand = readonly [number, ...number[]]
type ShowScreen = <State extends MatrixState>(state: State) => Promise<void>

export function openShell(
  page: Page,
  matrixCases: readonly MatrixCase[],
  language?: string,
): Promise<ShowScreen>
export function readEntries(
  page: Page,
  label: 'Focus trail',
): Promise<FocusEntry[]>
export function readEntries(
  page: Page,
  label: 'Sent commands',
): Promise<ShellCommand[]>
export function readOrders(page: Page): Promise<ShellCommand[]>
