export {}

declare global {
  interface Array<T> {
    findLast(
      predicate: (value: T, index: number, array: T[]) => unknown,
    ): T | undefined
    findLastIndex(
      predicate: (value: T, index: number, array: T[]) => unknown,
    ): number
  }

  interface ReadonlyArray<T> {
    findLast(
      predicate: (value: T, index: number, array: readonly T[]) => unknown,
    ): T | undefined
    findLastIndex(
      predicate: (value: T, index: number, array: readonly T[]) => unknown,
    ): number
  }
}
