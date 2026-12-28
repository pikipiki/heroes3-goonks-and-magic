import { useRef } from 'react'
import { TownArt } from '../../../components/lobby/TownArt/TownArt'
import { TownPicker } from '../../../components/lobby/TownPicker/TownPicker'
import { SetupChoiceCard } from '../../../components/setup/SetupChoiceCard/SetupChoiceCard'
import { useLastShown } from '../../../hooks/useLastShown'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box } from '../../../components/material/components.mjs'
import {
  isTownReady,
  readTownTile,
  townPictures,
} from '../../../utils/townTile'
import type { ReactNode } from 'react'
import type { TownTile } from '../../../utils/townTile.types'
import type { TownChoiceContainerProps } from './TownChoiceContainer.types'

function isSameTile(first: TownTile, second: TownTile): boolean {
  return (
    first.name === second.name &&
    first.backdrop === second.backdrop &&
    first.crest === second.crest
  )
}

function BrowseHint(): ReactNode {
  const translate = useTranslation()

  return (
    <>
      {`${translate('towns.browse')} `}
      <Box component="span" aria-hidden>
        ›
      </Box>
    </>
  )
}

export function TownChoiceContainer({
  root,
  library,
  picker,
  setting,
  title,
  badge,
  towns,
  chosen,
  waiting,
  busy = false,
  disabled,
  onChoose,
}: TownChoiceContainerProps): ReactNode {
  const card = useRef<HTMLElement>(null)
  const translate = useTranslation()
  const pictures = useSource(library.pictures)
  const town = towns.find((choice) => choice.id === chosen)
  const isReady = town !== undefined && isTownReady(town, pictures)
  const shown = useLastShown(
    isReady ? readTownTile(town, pictures) : null,
    isSameTile,
    waiting,
  )
  const request = picker.request?.setting === setting ? picker.request : null

  function choose(wanted: number): void {
    picker.close()

    if (!disabled && wanted !== chosen) {
      onChoose(wanted)
    }
  }

  function keepFocusOnCard(): void {
    if (disabled) {
      card.current?.focus({ preventScroll: true })
    }
  }

  return (
    <>
      <SetupChoiceCard
        control="castle"
        name={setting}
        cardRef={card}
        title={
          <>
            {badge}
            {title}
          </>
        }
        summary={translate('towns.start')}
        choice={shown?.name ?? translate('towns.none')}
        hint={<BrowseHint />}
        picture={<TownArt town={shown} />}
        busy={busy}
        opening={request?.ready === false}
        disabled={disabled || towns.length === 0}
        onOpen={() => void picker.open(setting, townPictures(towns))}
      />
      <TownPicker
        open={request?.ready === true}
        container={root}
        labels={{
          title,
          close: translate('common.close'),
          back: translate('common.back'),
        }}
        towns={towns.map((choice) => readTownTile(choice, pictures))}
        chosen={chosen}
        onChoose={choose}
        onClose={picker.close}
        onClosed={keepFocusOnCard}
      />
    </>
  )
}
