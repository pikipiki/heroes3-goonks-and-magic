export interface MediaQueryListLike {
  readonly matches?: boolean | null
}

export interface ScreenOrientationLike {
  readonly type?: string | null
}

export interface BrowserScreenLike {
  readonly orientation?: ScreenOrientationLike | null
}

export interface BrowserNavigatorLike {
  readonly userAgent?: string | null
  readonly userAgentData?: unknown
}

export interface BrowserWindowLike {
  readonly orientation?: number | null
  readonly navigator?: BrowserNavigatorLike | null
  readonly screen?: BrowserScreenLike | null
  readonly matchMedia?: (query: string) => MediaQueryListLike | null | undefined
  readonly innerWidth?: number | null
  readonly innerHeight?: number | null
}
