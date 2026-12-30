import { fileURLToPath } from 'node:url'
import typescript from 'typescript'
import { expect, it } from 'vitest'

it(
  'checks implicit any and nullability with the shared strict configuration',
  { timeout: 20000 },
  () => {
    const configPath = fileURLToPath(
      new URL('../../tsconfig.strict.json', import.meta.url),
    )
    const fixturePath = fileURLToPath(
      new URL('./strict-type-probe.ts', import.meta.url),
    )
    const config: Omit<
      ReturnType<typeof typescript.readConfigFile>,
      'config'
    > & { config?: unknown } = typescript.readConfigFile(
      configPath,
      typescript.sys.readFile,
    )

    expect(config.error).toBeUndefined()

    if (typeof config.config !== 'object' || config.config === null) {
      throw new Error('Missing strict configuration object')
    }

    if (!('compilerOptions' in config.config)) {
      throw new Error('Missing strict compiler options')
    }

    const { options, errors } = typescript.convertCompilerOptionsFromJson(
      config.config.compilerOptions,
      '.',
    )

    expect(errors).toEqual([])
    expect(options.strict).toBe(true)

    const probeOptions = { ...options, noEmit: true, types: [] }
    const host = typescript.createCompilerHost(probeOptions)
    const readSource = host.getSourceFile.bind(host)

    host.getSourceFile = (fileName, languageVersion, ...otherArguments) => {
      if (fileName === fixturePath) {
        return typescript.createSourceFile(
          fileName,
          `
        function increment(amount) { return amount + 1; }
        const creatureName: string = null;
        const acceptedInput: unknown = null;
      `,
          languageVersion,
        )
      }

      return readSource(fileName, languageVersion, ...otherArguments)
    }

    const program = typescript.createProgram([fixturePath], probeOptions, host)
    const diagnostics = typescript.getPreEmitDiagnostics(program)

    expect(diagnostics.map(({ code }) => code).sort()).toEqual([2322, 7006])
  },
)
