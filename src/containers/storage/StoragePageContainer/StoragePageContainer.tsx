import { useState } from 'react'
import {
  GAME_NAME,
  formatStorage,
  formatStorageFiles,
} from '../../../browser/game-storage.mjs'
import { StorageSizes } from '../../../components/menu/StorageSizes/StorageSizes'
import { StorageIdentity } from '../../../components/storage/StorageIdentity/StorageIdentity'
import { useLanguage } from '../../../hooks/useLanguage'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import { storageNotice } from '../../../utils/storageNotice'
import { StorageHelpContainer } from '../../menu/StorageHelpContainer/StorageHelpContainer'
import { ClearStorageContainer } from '../ClearStorageContainer/ClearStorageContainer'
import type { ReactNode } from 'react'
import type { StoragePageContainerProps } from './StoragePageContainer.types'

const HELP_ID = 'storage-browser-help'

export function StoragePageContainer({
  state,
  actions,
  hostname,
}: StoragePageContainerProps): ReactNode {
  const translate = useTranslation()
  const language = useLanguage()
  const { measure, notice } = useSource(state)
  const [isHelpOpen, setHelpOpen] = useState(false)
  const measuring = translate('storage.measuring')

  const sizes = [
    {
      name: translate('storage.gameFiles'),
      size: measure ? formatStorage(measure.gameBytes, language) : measuring,
    },
    {
      name: translate('storage.keptSaves'),
      size: measure
        ? `${formatStorage(measure.saveBytes, language)} · ${formatStorageFiles(measure.saveFiles, language)}`
        : measuring,
    },
  ]

  return (
    <Box className="storage-content ui-screen-content">
      <StorageIdentity
        name={GAME_NAME}
        place={translate('storage.place')}
        hostname={hostname}
      />
      <Typography component="p" variant="body2">
        {translate('storage.search')}
      </Typography>
      <Button
        type="button"
        className="ui-button"
        data-ui-variant="tonal"
        aria-expanded={isHelpOpen}
        aria-controls={isHelpOpen ? HELP_ID : undefined}
        onClick={() => setHelpOpen(!isHelpOpen)}
      >
        {translate('storage.where')}
      </Button>
      {isHelpOpen && (
        <Box id={HELP_ID}>
          <StorageHelpContainer />
        </Box>
      )}
      <StorageSizes sizes={sizes} />
      <Typography
        component="p"
        variant="body2"
        id="storage-status"
        role="status"
        aria-live="polite"
      >
        {storageNotice(notice, { language, translate })}
      </Typography>
      <ClearStorageContainer state={state} actions={actions} />
    </Box>
  )
}
