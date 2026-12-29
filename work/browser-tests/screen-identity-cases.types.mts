interface LocatorLike {
  count(): Promise<number>
  waitFor(): Promise<void>
  first(): LocatorLike
  isEnabled(): Promise<boolean>
}

export interface PageLike {
  viewportSize(): { width: number; height: number }
  getByRole(role: string, options?: { name?: RegExp | string }): LocatorLike
}
