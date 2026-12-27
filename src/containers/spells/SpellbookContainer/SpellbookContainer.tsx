import { DialogHeader } from '../../../components/layout/DialogHeader/DialogHeader'
import { VerticalTabs } from '../../../components/navigation/VerticalTabs/VerticalTabs'
import { SelectField } from '../../../components/setup/SelectField/SelectField'
import { SpellDetail } from '../../../components/spells/SpellDetail/SpellDetail'
import { SpellList } from '../../../components/spells/SpellList/SpellList'
import { SpellReuse } from '../../../components/spells/SpellReuse/SpellReuse'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box, Button, Stack, Typography } from '../../../ui/components.mjs'
import { spellbookView } from '../../../utils/spellbookView'
import type { ReactNode } from 'react'
import type { MessageKey } from '../../../i18n/messages'
import type {
  SpellbookContainerProps,
  SpellbookHeaderProps,
  SpellFiltersProps,
} from './SpellbookContainer.types'

const NAME_ID = 'spellbook-name'
const TITLE_ID = 'spellbook-title'
const CLOSE_ATTRIBUTES = { 'data-close-book': true }
const ADVENTURE = 'adventure'
const COMBAT = 'combat'

const SCHOOLS: readonly MessageKey[] = [
  'spellbook.allSchools',
  'spellbook.air',
  'spellbook.earth',
  'spellbook.fire',
  'spellbook.water',
]

function SpellFilters({ screen, actions }: SpellFiltersProps): ReactNode {
  const translate = useTranslation()
  const { book, combatSpells, schoolIndex } = screen

  function showAdventure(): void {
    actions.chooseContext(false)
  }

  function showCombat(): void {
    actions.chooseContext(true)
  }

  return (
    <>
      {!book.inCombat && (
        <VerticalTabs
          className="spell-contexts"
          orientation="responsive"
          label={translate('spellbook.types')}
          value={combatSpells ? COMBAT : ADVENTURE}
          items={[
            {
              value: ADVENTURE,
              label: translate('spellbook.adventure'),
              onClick: showAdventure,
            },
            {
              value: COMBAT,
              label: translate('spellbook.combat'),
              onClick: showCombat,
            },
          ]}
        />
      )}
      <Box className="spell-school-picker">
        <SelectField
          label={translate('spellbook.school')}
          value={String(schoolIndex)}
          choices={SCHOOLS.map((school, index) => ({
            value: String(index),
            label: translate(school),
          }))}
          onChange={(value) => actions.chooseSchool(Number(value))}
        />
      </Box>
    </>
  )
}

function SpellbookHeader({ view, onClose }: SpellbookHeaderProps): ReactNode {
  const translate = useTranslation()

  return (
    <DialogHeader
      title={
        <>
          <Box component="span" id={NAME_ID}>
            {translate('spellbook.title')}
          </Box>{' '}
          <Box component="small">{view.mana}</Box>
          {view.power && (
            <Box component="small" className="spell-effective-power">
              {view.power}
            </Box>
          )}
        </>
      }
      titleId={TITLE_ID}
      closeLabel={translate('common.close')}
      closeAttributes={CLOSE_ATTRIBUTES}
      onClose={onClose}
    />
  )
}

export function SpellbookContainer({
  state,
  actions,
  pictures,
}: SpellbookContainerProps): ReactNode {
  const translate = useTranslation()
  const screen = useSource(state)
  const view = spellbookView(screen, translate)
  const { spells, detail, reuse, cast } = view
  const { readOnly } = screen.book
  const { versions } = screen

  return (
    <>
      <SpellbookHeader view={view} onClose={actions.close} />
      {readOnly ? (
        <Typography
          component="p"
          variant="body2"
          className="spell-top-actions spell-inspection-note"
        >
          {translate('spellbook.readOnly')}
        </Typography>
      ) : (
        <Box className="spell-top-actions">
          <SpellReuse
            key={versions.buttons}
            reuse={reuse}
            label={translate('spellbook.reuseLast')}
            busy={screen.reusing}
            pictureOf={pictures.icon}
            onReuse={actions.reuseSpell}
          />
        </Box>
      )}
      <Box className="spell-workspace">
        <SpellFilters screen={screen} actions={actions} />
        <Box className="spell-content">
          <SpellList
            key={versions.list}
            label={translate('spellbook.list')}
            emptyLabel={translate('spellbook.empty')}
            spells={spells}
            pictures={pictures}
            onChoose={actions.chooseSpell}
          />
          <SpellDetail
            spell={detail}
            emptyLabel={translate('spellbook.select')}
            pictures={pictures}
          />
        </Box>
      </Box>
      {!readOnly && (
        <Stack
          component="footer"
          className="ui-action-dock"
          direction="row"
          spacing={1}
          useFlexGap
        >
          <Button
            key={versions.buttons}
            type="button"
            variant="contained"
            className="spell-confirm primary ui-button"
            data-ui-variant="filled"
            data-cast-spell
            disabled={cast.disabled}
            onClick={actions.castSpell}
          >
            {cast.label}
          </Button>
        </Stack>
      )}
    </>
  )
}
