import '../dom-environment.mjs'
import { existsSync } from 'node:fs'
import { copyFile, mkdtemp, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { inlineHostingBootScreen } from '../../../../../scripts/boot-screen.mjs'

type HostingCase = (namespace: unknown, address: string) => Promise<unknown>

interface Scenario {
  readonly secure: boolean
  readonly isolated: boolean
  readonly initialTries?: string
  readonly worker?: 'ready' | 'stalled' | 'blocked' | 'controllerchange'
}

const HOSTED_ENTRY = new URL(
  'https://example.test/fixture/index.html?lang=fr#section',
)
const RETRY_KEY = `heroes-goonk.isolation.${HOSTED_ENTRY.pathname}`
const HOSTING_PAGE_MARKUP = inlineHostingBootScreen(
  '<head></head><body></body>',
)
const BOOTSTRAP_MODULES = [
  'hosted-game-location.mjs',
  'hosting-retry-state.mjs',
]
const HOSTING_METADATA = 'meta[name^="goonk-hosting-messages-"]'
const ISOLATED: Scenario = { secure: true, isolated: true, initialTries: '1' }
const SETUP: Scenario = {
  secure: true,
  isolated: false,
  initialTries: '1',
  worker: 'ready',
}
const WAIT_FOR_CONTROLLER: Scenario = {
  secure: true,
  isolated: false,
  worker: 'controllerchange',
}
const BLOCKED: Scenario = {
  secure: true,
  isolated: false,
  initialTries: '2',
  worker: 'blocked',
}
const EXPIRED: Scenario = {
  secure: true,
  isolated: false,
  initialTries: '1',
  worker: 'stalled',
}

function replace(owner: object, name: string, value: unknown): () => void {
  const descriptor = Object.getOwnPropertyDescriptor(owner, name)
  Object.defineProperty(owner, name, {
    value,
    configurable: true,
    writable: true,
  })

  function restore(): void {
    if (descriptor) {
      Object.defineProperty(owner, name, descriptor)
    } else {
      Reflect.deleteProperty(owner, name)
    }
  }

  return restore
}

function setup(scenario: Scenario, includeMessages: boolean) {
  const log: unknown[] = []
  const status = document.createElement('p')
  const spinner = document.createElement('div')
  const controller = new AbortController()

  status.id = 'hosting-status'
  spinner.className = 'spinner-content'
  document.body.replaceChildren(status, spinner)
  const parsedPage = new DOMParser().parseFromString(
    HOSTING_PAGE_MARKUP,
    'text/html',
  )
  const messages = Array.from(
    parsedPage.head.querySelectorAll(HOSTING_METADATA),
  )
  if (includeMessages) {
    document.head.append(...messages)
  }

  sessionStorage.removeItem(RETRY_KEY)
  if (scenario.initialTries !== undefined) {
    sessionStorage.setItem(RETRY_KEY, scenario.initialTries)
  }

  function reload(): void {
    log.push(['reload', sessionStorage.getItem(RETRY_KEY)])
  }

  function navigate(url: URL): void {
    log.push(['navigate', String(url), sessionStorage.getItem(RETRY_KEY)])
  }

  async function register(
    url: string,
    options: RegistrationOptions,
  ): Promise<object> {
    log.push(['register', url, options])

    return {}
  }

  function timeout(duration: number): AbortSignal {
    log.push(['timeout', duration])
    if (scenario.worker === 'stalled') {
      queueMicrotask(() => controller.abort())
    }

    return controller.signal
  }

  function listenForController(
    name: string,
    listener: () => void,
    options?: AddEventListenerOptions,
  ): void {
    log.push(['listen', name, options?.once])
    queueMicrotask(listener)
  }

  const location = {
    href: HOSTED_ENTRY.href,
    pathname: HOSTED_ENTRY.pathname,
    search: HOSTED_ENTRY.search,
    hash: HOSTED_ENTRY.hash,
    reload,
    replace: navigate,
  }
  const cleanups = [
    replace(globalThis, 'isSecureContext', scenario.secure),
    replace(globalThis, 'crossOriginIsolated', scenario.isolated),
    replace(globalThis, 'location', location),
    replace(AbortSignal, 'timeout', timeout),
  ]
  if (scenario.worker) {
    const ready =
      scenario.worker === 'stalled'
        ? new Promise(() => {})
        : Promise.resolve({})
    cleanups.push(
      replace(navigator, 'serviceWorker', {
        register,
        ready,
        addEventListener: listenForController,
        controller: scenario.worker === 'ready' ? {} : null,
      }),
    )
  }

  function observe() {
    const retry = spinner.querySelector<HTMLButtonElement>('#hosting-retry')
    const beforeRetry = sessionStorage.getItem(RETRY_KEY)
    if (retry) {
      retry.click()
    }

    return {
      status: status.textContent,
      retryLabel: retry?.textContent,
      beforeRetry,
      afterRetry: sessionStorage.getItem(RETRY_KEY),
      log,
    }
  }

  function cleanup(): void {
    for (const restore of cleanups.reverse()) {
      restore()
    }

    sessionStorage.removeItem(RETRY_KEY)
    document.body.replaceChildren()
    for (const message of messages) {
      message.remove()
    }
  }

  return { observe, cleanup }
}

export function prepare(): void {
  setup(ISOLATED, false)
}

async function hosted(
  address: string,
  scenario: Scenario,
  includeMessages = true,
): Promise<unknown> {
  const scratch = await mkdtemp(join(tmpdir(), 'goonk-hosting-parity-'))
  const entry = join(scratch, 'hosting-bootstrap.mjs')
  const source = fileURLToPath(address)
  const fixture = setup(scenario, includeMessages)

  try {
    await copyFile(source, entry)
    const servedDirectory = dirname(source)

    for (const name of BOOTSTRAP_MODULES) {
      const dependency = join(servedDirectory, name)

      if (existsSync(dependency)) {
        await copyFile(dependency, join(scratch, name))
      }
    }

    await symlink(servedDirectory, join(scratch, 'web'), 'dir')
    await import(pathToFileURL(entry).href)

    return fixture.observe()
  } finally {
    fixture.cleanup()
    await rm(scratch, { recursive: true, force: true })
  }
}

function isolated(_namespace: unknown, address: string): Promise<unknown> {
  return hosted(address, ISOLATED, false)
}

function firstInstall(_namespace: unknown, address: string): Promise<unknown> {
  return hosted(address, SETUP)
}

function controllerChange(
  _namespace: unknown,
  address: string,
): Promise<unknown> {
  return hosted(address, WAIT_FOR_CONTROLLER)
}

function blocked(_namespace: unknown, address: string): Promise<unknown> {
  return hosted(address, BLOCKED)
}

function deadline(_namespace: unknown, address: string): Promise<unknown> {
  return hosted(address, EXPIRED)
}

export default function hostingCases(): Iterable<
  readonly [string, HostingCase]
> {
  return [
    ['isolated navigation preserves query and fragment', isolated],
    ['first installation records the attempt then reloads', firstInstall],
    [
      'the first installation awaits controllerchange once when needed',
      controllerChange,
    ],
    [
      'retry limit shows the physical retry button and clears the counter',
      blocked,
    ],
    ['the installation deadline produces a recoverable status', deadline],
  ]
}
