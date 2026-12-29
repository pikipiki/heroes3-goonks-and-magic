import type { PathLike } from 'node:fs'

export interface DefaultDirectoryNamesOptions {
  readonly encoding?: undefined
  readonly recursive?: boolean | undefined
  readonly withFileTypes?: false | undefined
}

declare module 'node:fs' {
  export function readdirSync(
    path: PathLike,
    options: DefaultDirectoryNamesOptions,
  ): string[]
}
