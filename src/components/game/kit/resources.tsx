import React from 'react'
import { Box } from '../../../components/material/components.mjs'
import type { ReactElement } from 'react'
import type {
  ResourceCostProps,
  ResourceStripProps,
  CreatureArtProps,
  StatGridProps,
} from './heroes-kit.types'

export function ResourceCost({
  cost,
  iconURL,
  labels = {},
  className = '',
  includeZero = false,
}: ResourceCostProps): ReactElement {
  const resourceCosts = Object.entries(cost)
  const visibleCosts = resourceCosts.filter(
    ([, amount]) => includeZero || amount !== 0,
  )

  return (
    <Box component={'span'} className={'hk-cost ' + className}>
      {visibleCosts.map(([entryKey, value]) => (
        <Box component={'span'} key={entryKey} className={'hk-cost-item'}>
          <Box
            component={'img'}
            src={iconURL(entryKey)}
            alt={labels[entryKey] || entryKey}
            width={24}
            height={24}
          />
          <Box component={'span'}>
            {entryKey === 'gold'
              ? new Intl.NumberFormat('fr-FR').format(value)
              : String(value)}
          </Box>
        </Box>
      ))}
    </Box>
  )
}

export function ResourceStrip({
  resources,
  iconURL,
  labels,
}: ResourceStripProps): ReactElement {
  return (
    <Box
      component={'div'}
      className={'hk-resource-strip'}
      role={'group'}
      aria-label={labels?.resources || 'Ressources'}
    >
      {Object.entries(resources).map(([entryKey, value]) => (
        <ResourceCost
          key={entryKey}
          cost={{
            [entryKey]: value,
          }}
          iconURL={iconURL}
          labels={labels}
          includeZero={true}
          className={'hk-resource-' + entryKey}
        />
      ))}
    </Box>
  )
}

export function CreatureArt({
  portrait,
  label,
  assetURL,
}: CreatureArtProps): ReactElement {
  const clip = React.useId()

  return (
    <Box
      component={'svg'}
      className={'hk-art'}
      viewBox={`0 0 ${portrait.w} ${portrait.h}`}
      role={'img'}
      aria-label={label}
    >
      <Box component={'title'}>{label}</Box>
      <Box component={'defs'}>
        <Box component={'clipPath'} id={clip}>
          <Box component={'rect'} width={portrait.w} height={portrait.h} />
        </Box>
      </Box>
      <Box component={'g'} clipPath={`url(#${clip})`}>
        <Box
          component={'image'}
          href={assetURL(portrait.file)}
          x={-portrait.x}
          y={-portrait.y}
          width={1536}
          height={1024}
        />
      </Box>
    </Box>
  )
}

export function StatGrid({ stats }: StatGridProps): ReactElement {
  return (
    <Box component={'dl'} className={'hk-stats'}>
      {stats.map(({ label, value }) => (
        <Box component={'div'} key={label}>
          <Box component={'dt'}>{label}</Box>
          <Box component={'dd'}>{value}</Box>
        </Box>
      ))}
    </Box>
  )
}
