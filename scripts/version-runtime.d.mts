import type { BinaryLike } from 'node:crypto'

export function versionModuleImports(source: string, version: string): string
export function versionScriptTags(html: string, version: string): string
export function versionStylesheetImports(
  source: string,
  version: string,
): string
export function createRuntimeVersion(
  html: BinaryLike,
  modules: Iterable<readonly [name: string, bytes: BinaryLike]>,
): string
