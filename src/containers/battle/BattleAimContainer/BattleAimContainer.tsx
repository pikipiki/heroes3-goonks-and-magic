import { formatEnemyLosses } from '../../../browser/ui/battle-losses.mjs'
import { AimPanel } from '../../../components/battle/AimPanel/AimPanel'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import type { ReactNode } from 'react'
import type { BattleAimContainerProps } from './BattleAimContainer.types'

export function BattleAimContainer({
  source,
  step,
}: BattleAimContainerProps): ReactNode {
  const translate = useTranslation()
  const duel = useSource(source)

  if (!duel) {
    return null
  }

  const { kind, actor, target, sides, rank } = duel
  const { attackLosses } = target
  const isShot = kind === 'shot'
  const sentence = translate(isShot ? 'battleAim.shot' : 'battleAim.strike')
  const title = sentence
    .replace('{actor}', () => actor.name ?? '')
    .replace('{target}', () => target.name ?? '')
  const forecast = translate('battleAim.losses')
  const losses = attackLosses
    ? forecast.replace('{losses}', formatEnemyLosses(attackLosses))
    : ''
  const place = translate('battleAim.side')
    .replace('{rank}', String(rank + 1))
    .replace('{count}', String(sides.length))
  const side = sides.length > 1 ? place : ''
  const labels = {
    title,
    losses,
    side,
    previous: translate('battleAim.previous'),
    next: translate('battleAim.next'),
    cancel: translate('battleAim.cancel'),
    attack: translate('battleAim.attack'),
  }

  return <AimPanel labels={labels} onStep={step} />
}
