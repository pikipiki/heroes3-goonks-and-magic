import type { BuildResult } from 'esbuild'

export function buildUI(): Promise<BuildResult<{ metafile: true }>>
