import { useRef, useState } from 'react'
import { savedGameTitle } from '../../../browser/scenario-title.mjs'
import { ChoicePicker } from '../../../components/setup/ChoicePicker/ChoicePicker'
import { SetupChoiceCard } from '../../../components/setup/SetupChoiceCard/SetupChoiceCard'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { PickerChoice } from '../../../components/setup/ChoicePicker/ChoicePicker.types'
import type { SaveChoiceContainerProps } from './SaveChoiceContainer.types'

const MAP_PICTURE = './web/h3-theme/adventure-map.svg'

export function SaveChoiceContainer({
  root,
  view: { saves, selectedIndex, shownName, busy, locked },
  onChoose,
}: SaveChoiceContainerProps): ReactNode {
  const [open, setOpen] = useState(false)
  const card = useRef<HTMLElement>(null)
  const translate = useTranslation()
  const hasShownSave = !busy && Boolean(shownName)
  const busyMessage = translate(
    shownName ? 'setup.selecting' : 'setup.loadingScenarios',
  )

  function choose(choice: PickerChoice): void {
    setOpen(false)

    if (choice.id !== selectedIndex) {
      onChoose(choice.id)
    }
  }

  function keepFocusOnCard(): void {
    if (locked) {
      card.current?.focus({ preventScroll: true })
    }
  }

  return (
    <>
      <SetupChoiceCard
        cardRef={card}
        title={translate('saves.title')}
        summary={translate('saves.adventure')}
        choice={
          hasShownSave ? (
            <Box component="bdi" translate="no">
              {shownName}
            </Box>
          ) : (
            translate('saves.choose')
          )
        }
        busyMessage={busy ? busyMessage : null}
        hint={translate(busy ? 'setup.wait' : 'saves.browse')}
        picture={
          <Box
            component="img"
            className="lobby-map-emblem"
            src={MAP_PICTURE}
            alt=""
          />
        }
        disabled={locked || saves.length === 0}
        onOpen={() => setOpen(true)}
      />
      <ChoicePicker
        open={open && !locked}
        container={root}
        labels={{
          title: translate('saves.title'),
          close: translate('common.close'),
          back: translate('common.back'),
          search: translate('picker.search'),
          searchField: translate('picker.searchField'),
          searchHint: translate('picker.searchHint'),
          empty: translate('picker.empty'),
        }}
        picture={MAP_PICTURE}
        choices={saves.map((save) => ({
          id: save.index,
          label: savedGameTitle(save),
        }))}
        onChoose={choose}
        onClose={() => setOpen(false)}
        onClosed={keepFocusOnCard}
      />
    </>
  )
}
