export interface ComparisonRoute {
  request: () => { url: () => string; headers: () => { authorization: string } }
  fulfill: (reply: { path?: string }) => void
  abort: () => void
}

export interface RouteObserver {
  abort: () => void
  fulfill: (reply: unknown) => void
}
