import { useLanguage } from '../../../hooks/useLanguage'
import { useTranslation } from '../../../hooks/useTranslation'
import { Button, Paper, Typography } from '../../../ui/components.mjs'

import type { ReactNode } from 'react'
import type {
  IntactOfferAction,
  IntactOfferLine,
  IntactOfferText,
} from '../../../browser/cave-builder-intact-view.types.mjs'
import type { MessageKey } from '../../../i18n/messages'
import type { CaveBuilderIntactOffersProps } from './CaveBuilderIntactOffers.types'

function offerText(
  content: IntactOfferText,
  readMessage: (messageKey: MessageKey) => string,
  translateNative: (value: string) => string,
): string {
  if (typeof content === 'string') {
    return translateNative(content)
  }

  let message = readMessage(content.key)
  for (const [parameter, value] of Object.entries(content.values ?? {})) {
    const replacement =
      typeof value === 'string' ? translateNative(value) : String(value)
    message = message.replaceAll(`{${parameter}}`, () => replacement)
  }

  return message
}

function renderOfferLine(
  { text, warning }: IntactOfferLine,
  position: number,
  resolveText: (content: IntactOfferText) => string,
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
  { choice, enabled, label }: IntactOfferAction,
  selectedIndex: number | undefined,
  onChoose: CaveBuilderIntactOffersProps['onChoose'],
  resolveText: (content: IntactOfferText) => string,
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

export function CaveBuilderIntactOffers({
  view: { intro, buildings },
  selectedIndex,
  translateNative,
  onChoose,
}: CaveBuilderIntactOffersProps): ReactNode {
  const readMessage = useTranslation()
  const language = useLanguage()

  function localize(value: string): string {
    return translateNative(value, language)
  }

  function resolveText(content: IntactOfferText): string {
    return offerText(content, readMessage, localize)
  }

  return (
    <>
      {intro.map((line, position) =>
        renderOfferLine(line, position, resolveText),
      )}
      {buildings.map(({ name, lines, actions }, position) => {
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
            {actions.map((action) =>
              renderOfferAction(action, selectedIndex, onChoose, resolveText),
            )}
          </Paper>
        )
      })}
    </>
  )
}
