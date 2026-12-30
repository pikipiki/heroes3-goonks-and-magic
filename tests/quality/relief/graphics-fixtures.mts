import { vi } from 'vitest'

export interface GraphicsCall {
  readonly name: string
  readonly values: readonly unknown[]
}

export interface FakeContext {
  readonly context: object
  readonly calls: readonly GraphicsCall[]
  readonly named: (name: string) => readonly (readonly unknown[])[]
}

type Answers = Readonly<Record<string, unknown>>

const CREATED = /^create|^getUniformLocation$/u
const CONSTANT = /^[A-Z][A-Z\d_]+$/u

export function createFakeContext(answers: Answers = {}): FakeContext {
  const calls: GraphicsCall[] = []
  const usual: Answers = {
    canvas: { width: 300, height: 600 },
    getProgramParameter: () => true,
    getExtension: () => ({}),
    getParameter: () => 8192,
    isContextLost: () => false,
    getShaderInfoLog: () => 'shader report',
    getProgramInfoLog: () => 'program report',
    TEXTURE0: 0,
    ...answers,
  }
  const members = new Map(Object.entries(usual))

  function answer(name: string, values: readonly unknown[]): unknown {
    calls.push({ name, values })
    const known = members.get(name)

    if (typeof known === 'function') {
      return Reflect.apply(known, undefined, values)
    }

    return CREATED.test(name) ? { name, order: calls.length } : undefined
  }

  function read(_target: object, key: string | symbol): unknown {
    const name = String(key)
    const known = members.get(name)
    const isValue = members.has(name) && typeof known !== 'function'

    if (isValue || CONSTANT.test(name)) {
      return known ?? name
    }

    return (...values: readonly unknown[]) => answer(name, values)
  }

  function write(_target: object, key: string | symbol, value: unknown) {
    members.set(String(key), value)

    return true
  }

  const context = new Proxy(
    {},
    { get: read, set: write, has: (_target, key) => members.has(String(key)) },
  )

  return {
    context,
    calls,
    named: (name) =>
      calls.filter((call) => call.name === name).map(({ values }) => values),
  }
}

export function stubScreen(isWide = false): void {
  vi.stubGlobal('matchMedia', () => ({ matches: isWide }))
}

export interface FakeFrames {
  readonly frames: {
    readonly request: (draw: (now: number) => void) => number
    readonly cancel: () => void
    readonly now: () => number
  }
  readonly advance: (milliseconds: number, step: number) => void
  readonly isWaiting: () => boolean
}

type Listener = (event: object) => void

export interface PictureSize {
  readonly width: number
  readonly height: number
}

export interface FakePage extends FakeFrames {
  readonly host: { readonly append: (canvas: object) => void }
  readonly isShown: () => boolean
  readonly announce: (name: string, event?: object) => void
  readonly changeSize: () => void
  readonly isFollowed: () => boolean
}

export function createFakeFrames(): FakeFrames {
  let clock = 0
  let waiting: ((now: number) => void) | undefined

  return {
    frames: {
      request: (draw) => {
        waiting = draw

        return 1
      },
      cancel: () => {
        waiting = undefined
      },
      now: () => clock,
    },
    advance: (milliseconds, step) => {
      const end = clock + milliseconds

      while (clock < end) {
        const draw = waiting

        clock += step
        waiting = undefined
        draw?.(clock)
      }
    },
    isWaiting: () => waiting !== undefined,
  }
}

function createListeners() {
  const listeners = new Map<string, Listener>()

  function addEventListener(
    name: string,
    listener: Listener,
    { signal }: { readonly signal: AbortSignal },
  ): void {
    listeners.set(name, listener)
    signal.addEventListener('abort', () => {
      listeners.delete(name)
    })
  }

  return { listeners, addEventListener }
}

export function createFakePage(
  context: (kind: string, canvas: PictureSize) => object | null,
): FakePage {
  const clock = createFakeFrames()
  const { listeners, addEventListener } = createListeners()
  let isShown = false
  let followSize: (() => void) | undefined
  const canvas = {
    width: 0,
    height: 0,
    addEventListener,
    getContext: (kind: string) => context(kind, canvas),
    setAttribute: vi.fn(),
    remove: () => {
      isShown = false
    },
  }

  class FakeResizeObserver {
    constructor(notify: () => void) {
      followSize = notify
    }

    observe = vi.fn()

    disconnect = (): void => {
      followSize = undefined
    }
  }

  function append(added: object): void {
    isShown = added === canvas
  }

  stubScreen()
  vi.stubGlobal('document', { addEventListener, createElement: () => canvas })
  vi.stubGlobal('addEventListener', addEventListener)
  vi.stubGlobal('devicePixelRatio', 1)
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal('requestAnimationFrame', clock.frames.request)
  vi.stubGlobal('cancelAnimationFrame', clock.frames.cancel)
  vi.spyOn(performance, 'now').mockImplementation(clock.frames.now)

  return {
    ...clock,
    host: { append },
    isShown: () => isShown,
    announce: (name, event = { preventDefault: vi.fn() }) => {
      listeners.get(name)?.(event)
    },
    changeSize: () => {
      followSize?.()
    },
    isFollowed: () => listeners.size > 0 || followSize !== undefined,
  }
}
