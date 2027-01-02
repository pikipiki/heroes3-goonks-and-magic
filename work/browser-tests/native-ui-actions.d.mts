import type { Locator, Page } from 'playwright-core'

interface NativeInput {
  readonly mouse?: boolean
}

export function revealNativeAction(
  page: Page,
  selector: string,
  input?: NativeInput,
): Promise<Locator>

export function selectNativeOption(
  page: Page,
  selector: string,
  value: string | number,
  input?: NativeInput,
): Promise<void>

export function selectHeroTab(
  page: Page,
  tab: string,
  input?: NativeInput,
): Promise<void>

export function selectLobbyIncome(
  page: Page,
  color: number,
  value: number,
  input?: NativeInput,
): Promise<void>

export function openNativeAccordion(
  page: Page,
  selector: string,
  input?: NativeInput,
): Promise<Locator>
