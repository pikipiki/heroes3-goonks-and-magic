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
  return (
    <Box component={'span'} className={'hk-cost ' + className}>
      {Object.entries(cost)
        .filter(([, amount]) => includeZero || amount !== 0)
        .map(([key, value]) => (
          <Box component={'span'} key={key} className={'hk-cost-item'}>
            <Box
              component={'img'}
              src={iconURL(key)}
              alt={labels[key] || key}
              width={24}
              height={24}
            />
            <Box component={'span'}>
              {key === 'gold'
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
      {Object.entries(resources).map(([key, value]) => (
        <ResourceCost
          key={key}
          cost={{
            [key]: value,
          }}
          iconURL={iconURL}
          labels={labels}
          includeZero={true}
          className={'hk-resource-' + key}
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
