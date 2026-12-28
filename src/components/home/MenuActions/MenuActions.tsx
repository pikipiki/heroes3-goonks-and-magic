import { Fragment } from 'react'
import { Button, Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { MenuActionsProps, MenuActionTone } from './MenuActions.types'

const NOT_IN_TAB_ORDER = -1

const TONE_CLASSES: Readonly<Record<MenuActionTone, string>> = {
  primary: 'ui-button primary',
  choice: 'ui-button',
  back: 'ui-button back-button',
}

function focusTitle(title: HTMLElement | null): void {
  title?.focus({ preventScroll: true })
}

export function MenuActions({
  title,
  hints = [],
  titleFocused = false,
  actions = [],
}: MenuActionsProps): ReactNode {
  return (
    <>
      <Typography
        component="h1"
        variant="h1"
        {...(titleFocused
          ? { ref: focusTitle, tabIndex: NOT_IN_TAB_ORDER }
          : {})}
      >
        {title}
      </Typography>
      {hints.length > 0 && (
        <Typography component="p" variant="body2">
          {hints.map((hint, position) => (
            <Fragment key={hint}>
              {position > 0 && <br />}
              {hint}
            </Fragment>
          ))}
        </Typography>
      )}
      {actions.map(
        ({
          name,
          label,
          tone = 'choice',
          busy,
          disabled = false,
          focused,
          attributes,
          onChoose,
        }) => (
          <Button
            key={name}
            type="button"
            variant={tone === 'primary' ? 'contained' : 'outlined'}
            className={TONE_CLASSES[tone]}
            data-ui-variant={tone === 'primary' ? 'filled' : 'tonal'}
            aria-busy={busy ? true : undefined}
            autoFocus={focused ?? false}
            disabled={disabled}
            onClick={onChoose}
            {...attributes}
          >
            {label}
          </Button>
        ),
      )}
    </>
  )
}
