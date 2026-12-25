import { createStateStore } from './engine/state-store.mjs'
import { scenarioPreview } from './scenario-preview.mjs'
import type { StateSource } from './engine/state-store.mjs'
import type { PreviewOptions } from './scenario-preview.mjs'

export type PreviewStatus = 'missing' | 'ready' | 'waiting'

export interface PreviewState {
  readonly status: PreviewStatus
  readonly source?: string
}

type PreviewSource = StateSource<PreviewState>

export type PreviewLibrary = (
  path: string,
  options?: PreviewOptions,
) => PreviewSource

const WAITING: PreviewState = { status: 'waiting' }
const MISSING: PreviewState = { status: 'missing' }

export function createPreviewSource(
  path: string,
  options: PreviewOptions,
): PreviewSource {
  const store = createStateStore(WAITING)

  async function load(): Promise<void> {
    const [source] = await scenarioPreview(path, options)
    store.publish(source === undefined ? MISSING : { status: 'ready', source })
  }

  function subscribe(listener: () => void): () => void {
    if (store.read().status !== 'ready') {
      void load()
    }

    return store.subscribe(listener)
  }

  return { read: store.read, subscribe }
}

const catalogueSources = new Map<string, PreviewSource>()
const engineSources = new Map<string, PreviewSource>()

export function previewSource(
  path: string,
  { catalogueOnly = false }: PreviewOptions = {},
): PreviewSource {
  const sources = catalogueOnly ? catalogueSources : engineSources
  const known = sources.get(path)

  if (known) {
    return known
  }

  const created = createPreviewSource(path, { catalogueOnly })
  sources.set(path, created)

  return created
}
