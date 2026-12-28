import { useLanguage } from '../../../hooks/useLanguage'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Button,
  Paper,
  Typography,
} from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type {
  BuilderOfferAction,
  BuilderOfferLine,
  BuilderOfferText,
  BuilderOfferValue,
} from '../../../browser/cave-builder-view.types.mjs'
import type { MessageKey } from '../../../i18n/messages'
import type { CaveBuilderOffersProps } from './CaveBuilderOffers.types'

function offerValue(
  value: BuilderOfferValue,
  readMessage: (messageKey: MessageKey) => string,
  translateNative: (value: string) => string,
): string {
  if (typeof value === 'number') {
    return String(value)
  }

  if (typeof value === 'object' && 'parts' in value) {
    const parts = value.parts.map((part) =>
      offerText(part, readMessage, translateNative),
    )

    return parts.join(', ')
  }

  return offerText(value, readMessage, translateNative)
}

function offerText(
  content: BuilderOfferText,
  readMessage: (messageKey: MessageKey) => string,
  translateNative: (value: string) => string,
): string {
  if (typeof content === 'string') {
    return translateNative(content)
  }

  let message = readMessage(content.key)
  for (const [parameter, value] of Object.entries(content.values ?? {})) {
    const replacement = offerValue(value, readMessage, translateNative)
    message = message.replaceAll(`{${parameter}}`, () => replacement)
  }

  return message
}

function renderOfferLine(
  { text, warning }: BuilderOfferLine,
  position: number,
  resolveText: (content: BuilderOfferText) => string,
): ReactNode {
  return (
    <Typography
      key={position}
      component="p"
      variant="body2"
      className={warning ? 'builder-ruin-warning' : undefined}
    >
      {resolveText(text)}
    </Typography>
  )
}

function renderOfferAction(
  { choice, enabled, label }: BuilderOfferAction,
  selectedIndex: number | undefined,
  onChoose: CaveBuilderOffersProps['onChoose'],
  resolveText: (content: BuilderOfferText) => string,
): ReactNode {
  const { offerIndex, operation, selection, option } = choice
  const caption = resolveText(label)

  return (
    <Button
      key={offerIndex}
      type="button"
      variant="outlined"
      className="ui-button"
      data-ui-variant="tonal"
      data-mui-component="Button"
      data-builder-op={operation}
      data-selection={selection}
      data-option={option === 0 ? undefined : option}
      aria-pressed={selectedIndex === offerIndex}
      disabled={!enabled}
      onClick={() => onChoose(choice, caption)}
    >
      {caption}
    </Button>
  )
}

export function CaveBuilderOffers({
  view: { intro, buildings, actions },
  selectedIndex,
  translateNative,
  onChoose,
}: CaveBuilderOffersProps): ReactNode {
  const readMessage = useTranslation()
  const language = useLanguage()

  function localize(value: string): string {
    return translateNative(value, language)
  }

  function resolveText(content: BuilderOfferText): string {
    return offerText(content, readMessage, localize)
  }

  return (
    <>
      {intro.map((line, position) =>
        renderOfferLine(line, position, resolveText),
      )}
      {buildings.map(({ name, lines, actions: buildingActions }, position) => {
        const heading = localize(name)

        return (
          <Paper
            key={`${name}:${position}`}
            component="article"
            variant="outlined"
            aria-label={heading || undefined}
          >
            {heading && (
              <Typography component="h3" variant="h3">
                {heading}
              </Typography>
            )}
            {lines.map((line, lineIndex) =>
              renderOfferLine(line, lineIndex, resolveText),
            )}
            {buildingActions.map((action) =>
              renderOfferAction(action, selectedIndex, onChoose, resolveText),
            )}
          </Paper>
        )
      })}
      {actions.map((action) =>
        renderOfferAction(action, selectedIndex, onChoose, resolveText),
      )}
    </>
  )
}
