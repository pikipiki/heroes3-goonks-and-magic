import type { CastleScenario } from './hosted-castles.mjs'
import { required } from './required-value.mjs'

export interface HostedScenario extends CastleScenario {
  readonly id: string
  readonly name?: string
  readonly players: number
  readonly width?: number
  readonly height?: number
}

export interface HostedCatalogue {
  readonly scenarios: readonly HostedScenario[]
  readonly turnMinutes?: unknown
}

type RequestCatalogue = (
  path: string,
  options: undefined,
  onWait?: () => void,
) => Promise<Response>

const isCatalogue = (value: unknown): value is HostedCatalogue =>
  typeof value === 'object' &&
  value !== null &&
  'scenarios' in value &&
  Array.isArray(value.scenarios)

export function scenarioMetadata(item: HostedScenario, humans?: number) {
  const { players, seats, castles } = item
  const slots = seats?.map((slot) => required(slot, 'player slot'))
  const humanSeats = slots?.filter((slot) => slot.human).length ?? players
  const minimum =
    slots?.filter((slot) => slot.color === 0 || !slot.computer).length ??
    players

  return {
    ...item,
    height: item.height ?? item.width,
    humans: humans ?? humanSeats,
    humanSeats,
    humanCounts: Array.from(
      { length: humanSeats - minimum + 1 },
      (_unused, offset) => humanSeats - offset,
    ),
    castleChoices: castles?.filter(
      (choices, index) =>
        seats?.[index]?.human !== false && Number(choices?.length) > 1,
    ).length,
  }
}

export function createCatalogues(request: RequestCatalogue) {
  const catalogues = new Map<number, HostedCatalogue>()
  const loading = new Map<number, Promise<HostedCatalogue>>()

  async function fetchCatalogue(total: number, onWait?: () => void) {
    const result = await request(`?players=${total}&mixed=1`, undefined, onWait)
    if (!result.ok) throw new Error('Catalogue unavailable.')

    const answer: unknown = await result.json()
    if (!isCatalogue(answer)) throw new Error('Invalid catalogue.')

    const catalogue = {
      ...answer,
      scenarios: answer.scenarios.map((item) => ({ ...item, players: total })),
    }
    catalogues.set(total, catalogue)

    return catalogue
  }

  return {
    has: (total: number) => catalogues.has(total),
    get: (total: number) => catalogues.get(total),
    all: () => [...catalogues.values()].flatMap(({ scenarios }) => scenarios),
    async load(total: number, onWait?: () => void) {
      const known = catalogues.get(total) ?? loading.get(total)
      if (known) return known

      const started = fetchCatalogue(total, onWait).finally(() =>
        loading.delete(total),
      )
      loading.set(total, started)

      return started
    },
  }
}

export type Catalogues = ReturnType<typeof createCatalogues>
