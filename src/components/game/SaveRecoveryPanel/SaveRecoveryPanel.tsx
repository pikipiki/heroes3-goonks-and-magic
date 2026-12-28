import { useState } from 'react'
import {
  Stack,
  Typography,
  List,
  ListItem,
  Alert,
  Input,
} from '../../../components/material/components.mjs'
import { HeroesPanel, HeroesButton, ConfirmDialog } from '../heroes-kit.mts'
import { useGameMessage, Empty, Action, Heading } from '../shared.js'
import type { ReactElement } from 'react'
import type {
  SaveCardsProps,
  SaveRecoveryPanelProps,
} from './SaveRecoveryPanel.types'
import type { RecoverySave } from '../services.types'

function SaveCards({
  saves,
  busy,
  onResume,
  onExport,
  onDelete,
  onDeleteSelected,
}: SaveCardsProps): ReactElement {
  const translate = useGameMessage()

  return (
    <List disablePadding>
      {saves.map((save) => (
        <ListItem key={save.id} disableGutters sx={{ display: 'block' }}>
          <HeroesPanel>
            <Stack sx={{ gap: 1 }}>
              <Heading>{save.name}</Heading>
              <Typography variant="body2">{save.description}</Typography>
              <Typography variant="caption">{save.dateLabel}</Typography>
              <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
                <Action
                  primary
                  onClick={() => onResume?.(save.id)}
                  disabled={busy || !onResume}
                >
                  {translate('gameComponents.resume')}
                </Action>
                <Action
                  onClick={() => onExport?.(save.id)}
                  disabled={busy || !onExport}
                >
                  {translate('gameComponents.export')}
                </Action>
                <Action
                  onClick={() => onDeleteSelected(save)}
                  disabled={busy || !onDelete}
                >
                  {translate('common.delete')}
                </Action>
              </Stack>
            </Stack>
          </HeroesPanel>
        </ListItem>
      ))}
    </List>
  )
}

function hasImportFile(files: unknown): files is { readonly 0: File } {
  const hasFirstFile = files && typeof files === 'object' && '0' in files

  return Boolean(hasFirstFile && files[0] instanceof File)
}

export function SaveRecoveryPanel({
  saves,
  onResume,
  onExport,
  onDelete,
  onImport,
  busy = false,
  error,
}: SaveRecoveryPanelProps): ReactElement {
  const translate = useGameMessage(),
    [deleting, setDeleting] = useState<RecoverySave | null>(null)

  return (
    <Stack data-game-component="save" sx={{ gap: 1.5 }}>
      {error && <Alert severity="error">{error}</Alert>}
      {saves.length ? (
        <SaveCards
          saves={saves}
          busy={busy}
          onResume={onResume}
          onExport={onExport}
          onDelete={onDelete}
          onDeleteSelected={setDeleting}
        />
      ) : (
        <Empty>{translate('gameComponents.noSavesFound')}</Empty>
      )}
      {onImport && (
        <HeroesButton component="label" disabled={busy}>
          {translate('gameComponents.importASave')}
          <Input
            type="file"
            sx={{ display: 'none' }}
            onChange={(event) => {
              const inputElement = event.target
              const files: unknown = Reflect.get(inputElement, 'files')
              if (hasImportFile(files)) {
                onImport(files[0])
              }

              inputElement.value = ''
            }}
          />
        </HeroesButton>
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={translate('gameComponents.deleteThisSave')}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            onDelete?.(deleting.id)
          }

          setDeleting(null)
        }}
        cancelLabel={translate('exchange.cancelFinish')}
        confirmLabel={translate('common.delete')}
      >
        <Typography>{deleting?.name}</Typography>
      </ConfirmDialog>
    </Stack>
  )
}
