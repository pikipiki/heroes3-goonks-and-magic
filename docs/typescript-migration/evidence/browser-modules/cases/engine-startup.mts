import { runInNewContext } from 'node:vm'

interface DownloadProgress {
  readonly loaded: number
  readonly total: number
}

interface ProgressEvent extends DownloadProgress {
  readonly attempt: number
}

interface LoaderState {
  dataFileDownloads?: Record<string, DownloadProgress>
}

type PackageFetcher = (name: string, init?: RequestInit) => Promise<Response>

interface ReadOptions {
  readonly module?: LoaderState
  readonly fetcher?: PackageFetcher
  readonly timeoutMs?: number
  readonly retries?: number
}

interface EngineStartup {
  readonly fetchEnginePackage: (
    name: string,
    size: number,
    options?: ReadOptions,
  ) => Promise<ArrayBuffer>
}

interface StartupTrace {
  readonly progress: ProgressEvent[]
  readonly failures: unknown[]
  latestFailure: unknown
}

const PACKAGE_NAME = 'fixture.data'
const PACKAGE_SIZE = 4

function streamedResponse(chunks: readonly Uint8Array[]): Response {
  function start(
    controller: ReadableStreamDefaultController<Uint8Array>,
  ): void {
    for (const chunk of chunks) {
      controller.enqueue(chunk)
    }

    controller.close()
  }

  return new Response(new ReadableStream({ start }))
}

async function withStartupGlobals(
  loader: LoaderState,
  fetcher: PackageFetcher,
  action: (trace: StartupTrace) => Promise<unknown>,
): Promise<unknown> {
  const trace: StartupTrace = {
    progress: [],
    failures: [],
    latestFailure: undefined,
  }
  function recordProgress(progress: ProgressEvent): void {
    trace.progress.push(progress)
  }

  function recordError(error: unknown): void {
    trace.latestFailure = error
  }

  function fail(error: unknown): void {
    trace.failures.push(error)
  }

  const descriptors: PropertyDescriptorMap = {
    Module: { value: loader },
    fetch: { value: fetcher },
    goonkEngineProgress: { set: recordProgress },
    goonkEngineStartupError: { set: recordError },
    goonkTemporaryBoot: { value: { fail } },
  }
  const fields = Object.keys(descriptors)
  const originals = new Map(
    fields.map((field) => [
      field,
      Object.getOwnPropertyDescriptor(globalThis, field),
    ]),
  )

  try {
    for (const [field, descriptor] of Object.entries(descriptors)) {
      Object.defineProperty(globalThis, field, {
        ...descriptor,
        configurable: true,
      })
    }

    return await action(trace)
  } finally {
    for (const [field, descriptor] of originals) {
      if (descriptor) {
        Object.defineProperty(globalThis, field, descriptor)
      } else {
        Reflect.deleteProperty(globalThis, field)
      }
    }
  }
}

async function defaultsAndRetry(startup: EngineStartup): Promise<unknown> {
  const calls: unknown[] = []
  const loader: LoaderState = {
    dataFileDownloads: { previous: { loaded: 2, total: 2 } },
  }

  async function fetcher(name: string, init?: RequestInit): Promise<Response> {
    calls.push([name, init?.cache, init?.signal instanceof AbortSignal])
    if (calls.length === 1) {
      return new Response(null, { status: 503 })
    }

    return streamedResponse([Uint8Array.of(3), Uint8Array.of(5, 7, 9)])
  }

  return withStartupGlobals(loader, fetcher, async (trace) => {
    const bytes = await startup.fetchEnginePackage(PACKAGE_NAME, PACKAGE_SIZE)

    return { bytes: Array.from(new Uint8Array(bytes)), calls, loader, trace }
  })
}

async function terminalFailure(startup: EngineStartup): Promise<unknown> {
  const loader: LoaderState = {}
  const terminal = new Error('fixture terminal')
  const calls: unknown[] = []

  async function fetcher(name: string, init?: RequestInit): Promise<Response> {
    calls.push([name, init?.cache])
    if (calls.length === 1) {
      return streamedResponse([Uint8Array.of(4, 6)])
    }

    throw terminal
  }

  return withStartupGlobals(loader, fetcher, async (trace) => {
    try {
      await startup.fetchEnginePackage(PACKAGE_NAME, PACKAGE_SIZE)
    } catch (error: unknown) {
      return {
        calls,
        loader,
        message: error instanceof Error ? error.message : String(error),
        sameRejection: error === terminal,
        sameStartupError: error === trace.latestFailure,
        sameBootError: error === trace.failures[0],
        bootCalls: trace.failures.length,
        progress: trace.progress,
      }
    }

    return { resolved: true, calls }
  })
}

async function deadlinesArePerAttempt(
  startup: EngineStartup,
): Promise<unknown> {
  const loader: LoaderState = {}
  const defaultLoader: LoaderState = {}
  const durations: number[] = []
  const controls: AbortController[] = []
  const seen: (AbortSignal | null | undefined)[] = []
  const timeoutDescriptor = Object.getOwnPropertyDescriptor(
    AbortSignal,
    'timeout',
  )

  function timeout(duration: number): AbortSignal {
    const controller = new AbortController()

    durations.push(duration)
    controls.push(controller)

    return controller.signal
  }

  async function fetcher(_name: string, init?: RequestInit): Promise<Response> {
    const signal = init?.signal
    seen.push(signal)
    if (seen.length === 1) {
      const first = controls[0]
      await Promise.resolve()
      first?.abort(new Error('fixture deadline'))
      if (!signal?.aborted) {
        throw new Error('fixture signal did not abort')
      }

      const reason: unknown = signal.reason

      throw reason
    }

    return streamedResponse([Uint8Array.of(8, 6, 4, 2)])
  }

  async function noNetwork(): Promise<Response> {
    throw new Error('fixture used global fetch instead of injected fetcher')
  }

  Object.defineProperty(AbortSignal, 'timeout', {
    value: timeout,
    configurable: true,
  })
  try {
    return await withStartupGlobals(defaultLoader, noNetwork, async (trace) => {
      const buffer = await startup.fetchEnginePackage(
        PACKAGE_NAME,
        PACKAGE_SIZE,
        {
          module: loader,
          fetcher,
          timeoutMs: 42,
          retries: 1,
        },
      )
      for (const controller of controls) {
        controller.abort()
      }

      const signalMatches = seen.map(
        (signal, index) => signal === controls[index]?.signal,
      )
      const distinctSignals = seen[0] !== seen[1]

      return {
        durations,
        signalMatches,
        distinctSignals,
        bytes: Array.from(new Uint8Array(buffer)),
        loader,
        defaultLoader,
        trace,
      }
    })
  } finally {
    if (timeoutDescriptor) {
      Object.defineProperty(AbortSignal, 'timeout', timeoutDescriptor)
    } else {
      Reflect.deleteProperty(AbortSignal, 'timeout')
    }
  }
}

async function lengthCheck(startup: EngineStartup): Promise<unknown> {
  const loader: LoaderState = {}

  async function fetcher(): Promise<Response> {
    return streamedResponse([Uint8Array.of(4, 6, 8)])
  }

  return withStartupGlobals(loader, fetcher, async (trace) => {
    try {
      await startup.fetchEnginePackage(PACKAGE_NAME, 2, { retries: 0 })
    } catch (error: unknown) {
      return {
        message: error instanceof Error ? error.message : String(error),
        reported: trace.latestFailure === error && trace.failures[0] === error,
        bootCalls: trace.failures.length,
        progress: trace.progress,
        loader,
      }
    }

    return { resolved: true }
  })
}

async function injectedFunction(startup: EngineStartup): Promise<unknown> {
  const loader: LoaderState = {}
  const sandbox = {
    AbortSignal,
    Uint8Array,
    Module: loader,
    fetch: fetcher,
    GOONK_ENGINE_PACKAGE_TIMEOUT_MS: 90_000,
    GOONK_ENGINE_PACKAGE_RETRIES: 1,
  }
  const injected = startup.fetchEnginePackage
    .toString()
    .replace('fetchEnginePackage', 'fetchRemotePackage')

  async function fetcher(): Promise<Response> {
    return streamedResponse([Uint8Array.of(13, 21, 34, 55)])
  }

  const result: unknown = runInNewContext(
    `${injected}\nfetchRemotePackage(${JSON.stringify(PACKAGE_NAME)}, ${PACKAGE_SIZE})`,
    sandbox,
  )
  const buffer: unknown = await result
  if (!(buffer instanceof ArrayBuffer)) {
    throw new Error('The injected function did not return an ArrayBuffer')
  }

  return { bytes: Array.from(new Uint8Array(buffer)), loader }
}

export default function engineStartupCases(): Iterable<
  readonly [string, (startup: EngineStartup) => Promise<unknown>]
> {
  return [
    ['global defaults, HTTP retry, chunk order and progress', defaultsAndRetry],
    ['terminal failure keeps identity and reports once', terminalFailure],
    [
      'distinct signals and an injected fetcher and module',
      deadlinesArePerAttempt,
    ],
    ['rejects even a complete stream with the wrong byte count', lengthCheck],
    [
      'the site builder can inject the function and its defaults',
      injectedFunction,
    ],
  ]
}
