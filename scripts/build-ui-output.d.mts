import type { BuildOptions, BuildResult, Metafile } from 'esbuild'

interface MuiRuntimeBuildOptions extends BuildOptions {
  outfile: 'web/ui/mui-runtime.mjs'
  entryPoints: ['src/main.tsx']
  bundle: true
  format: 'esm'
  metafile: true
  absWorkingDir?: never
  outExtension?: never
  outdir?: never
  plugins?: never
}

export type MuiRuntimeBuildResult = Omit<
  BuildResult<MuiRuntimeBuildOptions>,
  'metafile'
> & {
  metafile: Omit<Metafile, 'outputs'> & {
    outputs: Metafile['outputs'] & {
      'web/ui/mui-runtime.mjs': Metafile['outputs'][string]
    }
  }
}

declare module 'esbuild' {
  export function build(
    options: MuiRuntimeBuildOptions,
  ): Promise<MuiRuntimeBuildResult>
}
