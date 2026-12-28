import { cheatCodes, cheatObstacle } from '../../../browser/cheat-codes.mjs'
import { CheatCard } from '../../../components/menu/CheatCard/CheatCard'
import { useTranslation } from '../../../hooks/useTranslation'
import { Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { CheatsContainerProps } from './CheatsContainer.types'

export function CheatsContainer({
  game,
  onApply,
}: CheatsContainerProps): ReactNode {
  const translate = useTranslation()
  const { townName, selectedTownName, heroName } = game
  const chosenName = townName || selectedTownName || heroName

  return (
    <>
      <Typography component="p" variant="body2">
        {chosenName || translate('cheats.noGame')}
      </Typography>
      <Typography component="p" variant="body2">
        {translate('cheats.warning')}
      </Typography>
      {cheatCodes.map((cheat) => {
        const obstacle = cheatObstacle(cheat, game)

        return (
          <CheatCard
            key={cheat.id}
            cheatId={cheat.id}
            title={translate(`cheats.${cheat.name}`)}
            help={translate(`cheats.${cheat.name}Help`)}
            code={cheat.code}
            applyLabel={translate('cheats.apply')}
            obstacle={obstacle && translate(`cheats.${obstacle}`)}
            onApply={() => onApply(cheat)}
          />
        )
      })}
    </>
  )
}
