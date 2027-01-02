import type { Browser, Page } from 'playwright-core'

export type BannerCommand = NonNullable<
  NonNullable<typeof globalThis.Module>['_vcmiMobileCommand']
>
export interface BannerWindow extends Window {
  Module?: { _vcmiMobileCommand?: BannerCommand }
}
interface ArtifactSlot {
  readonly name?: string
  readonly slot: number
}
export interface BannerSheet {
  readonly id: number
  readonly henchman: {
    readonly unit: { readonly key: string }
    readonly revision: number
    readonly bannerStyle: number
    readonly canEquipHeldBanner?: boolean
    readonly canReturnBanner?: boolean
    readonly alive: boolean
  }
  readonly backpack: readonly ArtifactSlot[]
  readonly picked?: ArtifactSlot | null
}
export interface BannerState {
  readonly heroWindow: BannerSheet
}
interface BannerChange {
  readonly hero: number
  readonly revision: number
}
interface BannerStart {
  readonly henchmanType: string
  readonly bannerInventory: boolean
  readonly artifactLanguage: string
  readonly adventureSeed: number
}
export interface BannerContext {
  readonly browser: Browser
  readonly output: string
  readonly report: { scenarios: string[]; banner?: unknown }
  boot(options: BannerStart): Promise<void>
  sheet(): Promise<BannerSheet>
  state(): Promise<BannerState>
  command(action: number, slot: number): Promise<void>
  currentPage(): Page
  selectHeroTab(page: Page, tab: string): Promise<void>
  wait(check: () => unknown): Promise<unknown>
  wait(
    check: (change: BannerChange) => unknown,
    change: BannerChange,
  ): Promise<unknown>
}
export interface BannerSelection {
  readonly initial: BannerSheet
  readonly before: BannerSheet
}
export interface BannerSummary {
  revision: number
  style: number
  picked: string | null
  occupiedBackpack: number
  canReturn: boolean
}
