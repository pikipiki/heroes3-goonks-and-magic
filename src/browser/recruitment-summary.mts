import { getLanguage, translate } from './i18n.mjs'
import { resourceDescriptors, resourceIconURL } from './resources.mjs'

import type { AssetLocation, ResourceDescriptor } from './resources.mjs'
import type {
  RecruitAmountPrice,
  RecruitAmountSummaryProps,
} from '../components/creature/RecruitAmountSummary/RecruitAmountSummary.types.js'

interface RecruitableUnit {
  readonly cost?: readonly number[]
  readonly count?: number
}

interface RecruitmentState {
  readonly recruitUnit?: RecruitableUnit | null
  readonly recruitMaximum?: number
  readonly recruitAmount?: number
  readonly resourceTypes?: unknown
  readonly resources?: readonly number[] | null
}

interface SummaryOptions {
  readonly compact?: boolean
}

interface Offer {
  readonly french: boolean
  readonly stock: number
  readonly maximum: number
  readonly amount: number
  readonly describe: (values: readonly number[], groupGold?: boolean) => string
}

const minimumCostLength = 7
const spacedGold = new Intl.NumberFormat('fr-FR')

const groupedGold = (value: number) =>
  spacedGold.format(value).replace(/[\u00a0\u202f]/g, ' ')

const payable = (
  values: readonly number[],
  metadata: unknown,
  language: string,
) =>
  resourceDescriptors(values, metadata, language).filter(
    (resource) => resource.value > 0,
  )

function describeResources(
  values: readonly number[],
  metadata: unknown,
  language: string,
  groupGold: boolean,
) {
  return payable(values, metadata, language)
    .map((resource) => {
      const grouped = groupGold && resource.key === 'gold'
      const quantity = grouped ? groupedGold(resource.value) : resource.value

      return `${quantity} ${translate(resource.name, language).toLowerCase()}`
    })
    .join(' + ')
}

function completeCost(unit?: RecruitableUnit | null) {
  const cost = unit?.cost

  return Array.isArray(cost) && cost.length >= minimumCostLength ? cost : null
}

function offerDetails(offer: Offer, cost: readonly number[], compact: boolean) {
  const { french, stock, maximum, amount, describe } = offer
  const free = french ? 'gratuit' : 'free'
  const details = compact
    ? []
    : [
        (french ? 'Stock : ' : 'Available: ') + stock,
        (french ? 'Recrutables : ' : 'Can recruit: ') + maximum,
        (french ? 'Prix par unité : ' : 'Cost per unit: ') +
          (describe(cost) || free),
      ]
  if (amount > 0) {
    const total = cost.map((value) => value * amount)
    details.push(
      (french ? 'Total : ' : 'Total: ') + (describe(total, compact) || free),
    )
  }

  return details
}

function refusalReason(
  { french, stock, maximum, describe }: Offer,
  cost: readonly number[],
  owned: readonly number[] | null | undefined,
) {
  if (!stock) return french ? 'Stock épuisé.' : 'Out of stock.'

  if (maximum) return null

  const missing = describe(
    cost.map((value, index) => Math.max(0, value - (owned?.[index] || 0))),
  )
  if (missing)
    return french
      ? `Il manque ${missing} pour une unité.`
      : `Missing ${missing} for one unit.`

  return french
    ? 'Recrutement indisponible pour le moment.'
    : 'Recruitment unavailable at this time.'
}

export function recruitmentSummary(
  state: RecruitmentState,
  language: string = typeof window !== 'undefined' ? getLanguage() : 'fr',
  { compact = false }: SummaryOptions = {},
) {
  const french = language === 'fr'
  const unit = state.recruitUnit
  const cost = completeCost(unit)
  if (!cost)
    return french ? 'Chargement du recrutement…' : 'Loading recruitment…'

  const offer: Offer = {
    french,
    stock: Math.max(0, unit?.count || 0),
    maximum: Math.max(0, state.recruitMaximum || 0),
    amount: Math.max(0, state.recruitAmount || 0),
    describe: (values, groupGold = false) =>
      describeResources(values, state.resourceTypes, language, groupGold),
  }
  const reason = refusalReason(offer, cost, state.resources)

  return [
    ...offerDetails(offer, cost, compact),
    ...(reason === null ? [] : [reason]),
  ].join(' · ')
}

function describeAmountPrice(
  resource: ResourceDescriptor,
  amount: number,
  assets: readonly AssetLocation[],
): RecruitAmountPrice {
  const iconSource = resourceIconURL(resource, assets)
  const value = resource.value * amount
  const resourceKey = String(resource.key ?? '')
  const resourceLabel = String(resource.name ?? '')
  const quantityLabel =
    resource.key === 'gold' ? groupedGold(value) : String(value)

  if (iconSource) {
    return { resourceKey, resourceLabel, quantityLabel, iconSource }
  }

  return { resourceKey, resourceLabel, quantityLabel }
}

export function describeRecruitAmountSummary(
  state: RecruitmentState,
  language: string = getLanguage(),
  assets: readonly AssetLocation[] = globalThis.window?.goonkAssetURLs || [],
): Omit<RecruitAmountSummaryProps, 'totalLabel' | 'freeLabel'> {
  const cost = completeCost(state.recruitUnit)
  if (!cost) {
    const loadingLabel = recruitmentSummary(state, language, { compact: true })
    const prices: RecruitAmountPrice[] = []

    return { loadingLabel, prices }
  }

  const amount = Math.max(0, state.recruitAmount || 0)
  const prices = payable(cost, state.resourceTypes, language).map((resource) =>
    describeAmountPrice(resource, amount, assets),
  )
  const unavailableLabel = recruitmentSummary(
    { ...state, recruitAmount: 0 },
    language,
    {
      compact: true,
    },
  )
  if (unavailableLabel) {
    return { prices, unavailableLabel }
  }

  return { prices }
}
