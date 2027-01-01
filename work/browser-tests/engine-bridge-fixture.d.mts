import type { Locator, Page } from 'playwright-core'
import type {
  BrowserRun,
  Box,
  EdgedBox,
  EngineBridgeOptions,
  StorageState,
  EngineBridge,
  BoxEdges,
} from './engine-bridge-fixture.types.mts'

export type {
  BrowserName,
  BrowserRun,
  Box,
  EdgedBox,
  EngineBridgeOptions,
  StorageState,
  EngineCall,
  DialogSnapshot,
  SurfaceSnapshot,
  MediaSnapshot,
  EngineBridge,
  BoxEdges,
} from './engine-bridge-fixture.types.mts'

export function forEachBrowser(
  run: (browser: BrowserRun) => Promise<void> | void,
): Promise<void>

export function serveSources(
  page: Page,
  overrides?: Readonly<Record<string, string>>,
): Promise<void>

export function eventually<Result, Accepted extends Result>(
  read: () => Result | PromiseLike<Result>,
  accept: (value: Result) => value is Accepted,
  message: string,
  limit?: number,
): Promise<Accepted>

export function eventually<Result>(
  read: () => Result | PromiseLike<Result>,
  accept: (value: Result) => unknown,
  message: string,
  limit?: number,
): Promise<Result>

export function savedLanguage(value: string, origin?: string): StorageState

export function expectClass(
  locator: Locator,
  expected: string,
  message: string,
): Promise<void>

export function colourSpread(locator: Locator): Promise<number>

export function assertInside(box: Box, frame: Box, message: string): void

export function visibleBox(locator: Locator, message: string): Promise<EdgedBox>

export function boxesOverlap(first: BoxEdges, second: BoxEdges): boolean

export function elementReference(locator: Locator): Promise<string>

export function containerBox(
  locator: Locator,
  content: RegExp,
  levels?: number,
): Promise<Box>

export function focusedElement(scope: Locator | Page): Promise<string>

export function openEngineBridge(
  page: Page,
  options?: EngineBridgeOptions,
): Promise<EngineBridge>
