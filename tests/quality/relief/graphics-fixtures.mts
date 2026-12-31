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

function accept(): boolean {
  return true
}

function refuse(): boolean {
  return false
}

function describeExtension(): object {
  const loseContext = vi.fn()

  return { loseContext }
}

function largestTexture(): number {
  return 8192
}

function shaderReport(): string {
  return 'shader report'
}

function programReport(): string {
  return 'program report'
}

const CREATED = /^create|^getUniformLocation$/u
const CONSTANT = /^[A-Z][A-Z\d_]+$/u

export function createFakeContext(answers: Answers = {}): FakeContext {
  const calls: GraphicsCall[] = []
  const usual: Answers = {
    canvas: { width: 300, height: 600 },
    getProgramParameter: accept,
    getExtension: describeExtension,
    getParameter: largestTexture,
    isContextLost: refuse,
    getShaderInfoLog: shaderReport,
    getProgramInfoLog: programReport,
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

  function read(_target: object, member: string | symbol): unknown {
    const name = String(member)
    const known = members.get(name)
    const isValue = members.has(name) && typeof known !== 'function'

    if (isValue || CONSTANT.test(name)) {
      return known ?? name
    }

    return (...values: readonly unknown[]) => answer(name, values)
  }

  function write(
    _target: object,
    member: string | symbol,
    value: unknown,
  ): boolean {
    members.set(String(member), value)

    return true
  }

  function hasMember(_target: object, member: string | symbol): boolean {
    return members.has(String(member))
  }

  function named(name: string): readonly (readonly unknown[])[] {
    const sameCalls = calls.filter((call) => call.name === name)

    return sameCalls.map(({ values }) => values)
  }

  const context = new Proxy({}, { get: read, set: write, has: hasMember })

  return {
    context,
    calls,
    named,
  }
}

export function stubScreen(isWide = false): void {
  vi.stubGlobal('matchMedia', () => ({ matches: isWide }))
}

export interface FakeFrames {
  readonly frames: {
    readonly request: (draw: (moment: number) => void) => number
    readonly cancel: () => void
    readonly now: () => number
  }
  readonly advance: (milliseconds: number, step: number) => void
  readonly isWaiting: () => boolean
}

type Listener = (event: object) => void

interface FakeListeners {
  readonly listeners: Map<string, Listener>
  readonly addEventListener: (
    name: string,
    listener: Listener,
    options: { readonly signal: AbortSignal },
  ) => void
}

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
  let waiting: ((moment: number) => void) | undefined

  function request(draw: (moment: number) => void): number {
    waiting = draw

    return 1
  }

  function cancel(): void {
    waiting = undefined
  }

  function readClock(): number {
    return clock
  }

  function advance(milliseconds: number, step: number): void {
    const finish = clock + milliseconds

    while (clock < finish) {
      const draw = waiting

      clock += step
      waiting = undefined
      draw?.(clock)
    }
  }

  function isWaiting(): boolean {
    return waiting !== undefined
  }

  const frames = { request, cancel, now: readClock }

  return { frames, advance, isWaiting }
}

function createListeners(): FakeListeners {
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
  let isVisible = false
  let followSize: (() => void) | undefined

  function getContext(kind: string): object | null {
    return context(kind, canvas)
  }

  function remove(): void {
    isVisible = false
  }

  const canvas = {
    width: 0,
    height: 0,
    addEventListener,
    getContext,
    setAttribute: vi.fn(),
    remove,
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
    isVisible = added === canvas
  }

  function createElement(): object {
    return canvas
  }

  function isShown(): boolean {
    return isVisible
  }

  function announce(
    name: string,
    event: object = { preventDefault: vi.fn() },
  ): void {
    listeners.get(name)?.(event)
  }

  function changeSize(): void {
    followSize?.()
  }

  function isFollowed(): boolean {
    return listeners.size > 0 || followSize !== undefined
  }

  stubScreen()
  vi.stubGlobal('document', { addEventListener, createElement })
  vi.stubGlobal('addEventListener', addEventListener)
  vi.stubGlobal('devicePixelRatio', 1)
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal('requestAnimationFrame', clock.frames.request)
  vi.stubGlobal('cancelAnimationFrame', clock.frames.cancel)
  vi.spyOn(performance, 'now').mockImplementation(clock.frames.now)

  return {
    ...clock,
    host: { append },
    isShown,
    announce,
    changeSize,
    isFollowed,
  }
}
