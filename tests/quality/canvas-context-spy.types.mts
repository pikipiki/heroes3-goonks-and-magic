export interface CanvasContextSpyTarget {
  getContext: (
    ...parameters: Parameters<HTMLCanvasElement['getContext']>
  ) => unknown
}
