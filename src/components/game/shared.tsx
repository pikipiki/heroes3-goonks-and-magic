import { readMessage } from '../../i18n/messages'
import { createContext, useContext } from 'react'
import {
  Box,
  Typography,
  Stack,
  Alert,
  TextField,
  MenuItem,
} from '../../components/material/components.mjs'
import { HeroesButton, ResourceCost } from './heroes-kit.mts'

import type { MessageKey } from '../../i18n/messages'
import type { ReactElement, ReactNode } from 'react'
import type {
  GameUIProviderProps,
  GamePictureProps,
  GameCostProps,
  GameChildrenProps,
  GameStatusProps,
  GameActionProps,
  GameSelectFieldProps,
  GameItemCopyProps,
  GameText,
} from './shared.types'

const Language = createContext('fr')
const DEFAULT_PICTURE_SIZE = 48
const COPY_GAP = 0.5

export function GameUIProvider({
  language = 'fr',
  children,
}: GameUIProviderProps): ReactElement {
  return <Language.Provider value={language}>{children}</Language.Provider>
}

export function useGameText(): GameText {
  const language = useContext(Language)

  return (french, english) => (language === 'fr' ? french : english)
}

export function useGameMessage(): (key: MessageKey) => string {
  const language = useContext(Language) === 'fr' ? 'fr' : 'en'

  return (entryKey) => readMessage(entryKey, language)
}

export function Picture({
  src: mediaSource,
  alt: imageAlt = '',
  size = DEFAULT_PICTURE_SIZE,
  ...props
}: GamePictureProps): ReactElement | null {
  return mediaSource ? (
    <Box
      component="img"
      src={mediaSource}
      alt={imageAlt}
      sx={{ width: size, height: size, objectFit: 'contain', flexShrink: 0 }}
      {...props}
    />
  ) : null
}

export function Cost({ cost, iconURL, labels }: GameCostProps): ReactElement {
  const translate = useGameMessage()
  if (cost == null) {
    return (
      <Typography component="span" variant="body2">
        {translate('gameComponents.costUnavailable')}
      </Typography>
    )
  }

  const costMarkup = Object.values(cost).some(Number) ? (
    <ResourceCost cost={cost} iconURL={iconURL} labels={labels} />
  ) : (
    <Typography component="span" variant="body2">
      {translate('recruitment.freeTotal')}
    </Typography>
  )

  return costMarkup
}

export function Empty({ children }: GameChildrenProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Alert severity="info">
      {children || translate('gameComponents.noItemsAvailable')}
    </Alert>
  )
}

export function Status({ busy, error, children }: GameStatusProps): ReactNode {
  const translate = useGameMessage()
  if (error) {
    return <Alert severity="error">{error}</Alert>
  }

  if (busy) {
    return (
      <Alert severity="info" aria-busy="true">
        {translate('gameComponents.loading')}
      </Alert>
    )
  }

  return children
}

export function Action({
  onClick,
  disabled,
  children,
  primary = false,
  ...props
}: GameActionProps): ReactElement {
  return (
    <HeroesButton
      tone={primary ? 'primary' : 'secondary'}
      onClick={onClick}
      disabled={disabled || !onClick}
      {...props}
    >
      {children}
    </HeroesButton>
  )
}

export function SelectField({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: GameSelectFieldProps): ReactElement {
  return (
    <TextField
      select
      fullWidth
      label={label}
      value={value ?? ''}
      onChange={(event) => onChange?.(event.target.value)}
      disabled={disabled || !onChange}
    >
      {options.map((option) => (
        <MenuItem
          key={option.value}
          value={option.value}
          disabled={option.disabled}
        >
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  )
}

export function Heading({ children }: GameChildrenProps): ReactElement {
  return (
    <Typography component="h3" variant="h3">
      {children}
    </Typography>
  )
}

export function ItemCopy({
  title,
  description,
}: GameItemCopyProps): ReactElement {
  return (
    <Stack sx={[{ minWidth: 0 }, { gap: COPY_GAP }]}>
      <Typography component="span" variant="body1">
        {title}
      </Typography>
      {description && (
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
      )}
    </Stack>
  )
}
