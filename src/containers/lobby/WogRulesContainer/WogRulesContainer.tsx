import { useState } from 'react'
import { WogRule } from '../../../components/lobby/WogRule/WogRule'
import { SetupDisclosure } from '../../../components/setup/SetupDisclosure/SetupDisclosure'
import { useLanguage } from '../../../hooks/useLanguage'
import { useTranslation } from '../../../hooks/useTranslation'
import { readWogRules } from '../../../i18n/wog-rules'
import { Box, Typography } from '../../../components/material/components.mjs'
import { wogRuleChoices } from '../../../utils/wogRuleChoices'
import type { ReactNode } from 'react'
import type { WogRulesContainerProps } from './WogRulesContainer.types'

export function WogRulesContainer({
  rules,
  disabled,
  onChoose,
}: WogRulesContainerProps): ReactNode {
  const [open, setOpen] = useState(false)
  const language = useLanguage()
  const translate = useTranslation()

  if (!rules) {
    return null
  }

  const { values, status } = rules

  return (
    <SetupDisclosure
      className="wog-options lobby-panel"
      title={translate('rules.title')}
      open={open}
      busy={status === 'pending'}
      onToggle={setOpen}
    >
      <Box className="lobby-panel-body">
        <Typography component="p" variant="body2" className="lobby-help">
          {translate('rules.help')}
        </Typography>
        <Box className="wog-rules">
          {readWogRules(language)
            .slice(0, values.length)
            .map(({ title, help }, index) => (
              <WogRule
                key={title}
                title={title}
                help={help}
                choices={wogRuleChoices(index).map(({ value, label }) => ({
                  value,
                  label: translate(label),
                }))}
                value={values[index]}
                disabled={disabled}
                onChoose={(value) => onChoose(index, value)}
              />
            ))}
        </Box>
        <Typography
          component="p"
          variant="body2"
          className="wog-options-status"
          role="status"
        >
          {translate(`rules.${status}`)}
        </Typography>
      </Box>
    </SetupDisclosure>
  )
}
