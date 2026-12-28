import { PanelHeader } from '../../../components/layout/PanelHeader/PanelHeader'
import { ProgressionOffers } from '../../../components/progression/ProgressionOffers/ProgressionOffers'
import { ProgressionRules } from '../../../components/progression/ProgressionRules/ProgressionRules'
import { SelectField } from '../../../components/setup/SelectField/SelectField'
import { useLanguage } from '../../../hooks/useLanguage'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Box,
  Button,
  Stack,
  Typography,
} from '../../../components/material/components.mjs'
import { progressionView } from '../../../utils/progressionView'
import type { ReactNode } from 'react'
import type {
  ProgressionContainerProps,
  ProgressionFooterProps,
} from './ProgressionContainer.types'

const CLOSE_ATTRIBUTES = { 'data-progression-cancel': true }
const TITLE_ID = 'progression-title'

function ProgressionFooter({
  view,
  actions,
}: ProgressionFooterProps): ReactNode {
  return (
    <Stack
      component="footer"
      className="ui-action-dock"
      direction="row"
      spacing={1}
      useFlexGap
    >
      <Typography
        component="p"
        className="progression-summary"
        aria-live="polite"
      >
        {view.summary}
      </Typography>
      <Button
        type="button"
        variant="contained"
        className="primary ui-button"
        data-ui-variant="filled"
        data-progression-confirm
        disabled={view.confirmDisabled}
        onClick={actions.confirm}
      >
        {view.confirmLabel}
      </Button>
      {view.leaveLabel !== null && (
        <Button
          type="button"
          variant="outlined"
          className="ui-button"
          data-ui-variant="tonal"
          onClick={actions.cancel}
        >
          {view.leaveLabel}
        </Button>
      )}
    </Stack>
  )
}

export function ProgressionContainer({
  state,
  actions,
  describe,
  paintIcon,
}: ProgressionContainerProps): ReactNode {
  const translate = useTranslation()
  const language = useLanguage()
  const screen = useSource(state)
  const view = progressionView(screen, { language, translate }, describe)

  return (
    <>
      <PanelHeader
        title={view.title}
        titleId={TITLE_ID}
        closeLabel={translate('common.close')}
        closeAttributes={CLOSE_ATTRIBUTES}
        onClose={actions.cancel}
      />
      <Box key={screen.query} className="progression-scroll">
        {view.prompt === null ? (
          <ProgressionRules
            title={translate('progression.rules')}
            rules={view.rules}
          />
        ) : (
          <Typography component="p" variant="body2">
            {view.prompt}
          </Typography>
        )}
        {view.families.length > 0 && (
          <Box className="progression-family">
            {translate('progression.family')}
            <SelectField
              label={translate('progression.family')}
              value={view.family}
              choices={view.families}
              onChange={(family) => actions.chooseFamily(Number(family))}
            />
          </Box>
        )}
        <ProgressionOffers
          offers={view.offers}
          paintIcon={paintIcon}
          onChoose={actions.choose}
        />
      </Box>
      <ProgressionFooter view={view} actions={actions} />
    </>
  )
}
