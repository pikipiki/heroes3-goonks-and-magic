import { heroHireInspectionDisabled } from '../../../browser/hero-hire-inspection-tab.mts'
import { heroHireDisabled } from '../../../browser/hero-hire-disabled.mts'
import { useState } from 'react'
import {
  Box,
  Stack,
  Typography,
  Tabs,
  Tab,
  Alert,
} from '../../../components/material/components.mjs'
import { ConfirmDialog } from '../heroes-kit.mts'
import { HeroIdentityCard } from '../HeroIdentityCard/HeroIdentityCard.js'
import { useGameMessage, Cost, Empty, Action } from '../shared.js'
import type { ReactElement } from 'react'
import type { HeroHireCardProps } from './HeroHireCard.types'

export function HeroHireCard({
  hero,
  cost,
  iconURL,
  labels,
  previews = {},
  onInspect,
  onRecruit,
  canRecruit = true,
  reason,
}: HeroHireCardProps): ReactElement {
  const translate = useGameMessage(),
    [activeTab, setTab] = useState('skills'),
    [confirm, setConfirm] = useState(false)
  const tabs = [
    ['skills', translate('heroSheet.skills')],
    ['equipment', translate('tavern.equipment')],
    ['spells', translate('gameComponents.spellbook')],
  ]

  return (
    <Stack data-game-component="hire" sx={{ gap: 2 }}>
      <HeroIdentityCard hero={hero} />
      <Tabs
        value={activeTab}
        onChange={(_event, value: string) => setTab(value)}
        variant="scrollable"
        aria-label={translate('gameComponents.heroHiringPreview')}
      >
        {tabs.map(([value, label]) => (
          <Tab key={value} value={value} label={label} />
        ))}
      </Tabs>
      <Box
        role="region"
        aria-label={tabs.find(([tabId]) => tabId === activeTab)?.[1]}
      >
        {previews[activeTab] || <Empty />}
      </Box>
      <Cost cost={cost} iconURL={iconURL} labels={labels} />
      {reason && <Alert severity="warning">{reason}</Alert>}
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        <Action
          onClick={() => onInspect?.('skills')}
          disabled={heroHireInspectionDisabled(Boolean(onInspect))}
        >
          {translate('gameComponents.heroDetails')}
        </Action>
        <Action
          primary
          onClick={() => setConfirm(true)}
          disabled={heroHireDisabled(Boolean(onRecruit), canRecruit)}
        >
          {translate('tavern.recruit')}
        </Action>
      </Stack>
      <ConfirmDialog
        open={confirm}
        title={translate('gameComponents.recruitThisHero')}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false)
          onRecruit?.(hero.id)
        }}
        cancelLabel={translate('exchange.cancelFinish')}
        confirmLabel={translate('tavern.recruit')}
      >
        <Typography>{hero.name}</Typography>
        <Cost cost={cost} iconURL={iconURL} labels={labels} />
      </ConfirmDialog>
    </Stack>
  )
}
