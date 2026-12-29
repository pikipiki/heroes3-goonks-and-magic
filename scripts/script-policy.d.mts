import type { BinaryLike } from 'node:crypto'

export function bundledScriptSources(
  rootScripts: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
): string[]
export function inlineScriptHashes(html: string): string[]
export function authorizeExternalScripts(
  html: string,
  readFile: (filename: string) => BinaryLike,
): { html: string; hashes: string[] }
export function scriptPolicy(
  documents: readonly string[],
  externalHashes?: readonly string[],
  scriptSources?: readonly string[],
  env?: Readonly<Record<string, string | undefined>>,
): string
export function applyScriptPolicy(html: string, policy: string): string
