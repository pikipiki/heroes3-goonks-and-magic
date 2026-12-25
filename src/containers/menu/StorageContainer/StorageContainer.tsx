import { blocksStorage } from '../../../browser/game-menu-state.mjs'
import {
  GAME_NAME,
  formatStorage,
  formatStorageFiles,
} from '../../../browser/game-storage.mjs'
import { MenuButton } from '../../../components/menu/MenuButton/MenuButton'
import { StorageSizes } from '../../../components/menu/StorageSizes/StorageSizes'
import { useLanguage } from '../../../hooks/useLanguage'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box, Typography } from '../../../ui/components.mjs'
import type { ReactNode } from 'react'
import type { StorageContainerProps } from './StorageContainer.types'

const HELP_PAGE = 'storage-help'

export function StorageContainer({
  screen,
  actions,
  hostname,
  guardFocus,
}: StorageContainerProps): ReactNode {
  const translate = useTranslation()
  const language = useLanguage()
  const { storage, temporaryStorage, returnedFrom } = screen
  const isBlocked = blocksStorage(screen.game)

  if (temporaryStorage) {
    return translate('storage.temporary')
  }

  function sizeText(bytes: number, files?: number): string {
    const size = formatStorage(bytes, language)

    return files === undefined
      ? size
      : `${size} · ${formatStorageFiles(files, language)}`
  }

  const [gameSize, saveSize] =
    storage.phase === 'measured'
      ? [
          sizeText(storage.gameBytes),
          sizeText(storage.saveBytes, storage.saveFiles),
        ]
      : [
          translate(`storage.${storage.phase}`),
          translate(`storage.${storage.phase}`),
        ]

  return (
    <>
      <Box component="section" className="storage-identity">
        <Box component="strong">{GAME_NAME}</Box>
        <Typography component="p" variant="body2">
          {translate('storage.place')}
        </Typography>
        <Box component="code" className="storage-site">
          {hostname}
        </Box>
      </Box>
      <Typography component="p" variant="body2">
        {translate('storage.search')}
      </Typography>
      <MenuButton
        name={HELP_PAGE}
        label={translate('storage.where')}
        focused={returnedFrom === HELP_PAGE}
        buttonRef={guardFocus}
        onPress={() => actions.show(HELP_PAGE)}
      />
      <StorageSizes
        sizes={[
          { name: translate('storage.gameFiles'), size: gameSize },
          { name: translate('storage.saves'), size: saveSize },
        ]}
      />
      <Typography component="p" variant="body2">
        {translate('storage.manageHelp')}
      </Typography>
      <MenuButton
        name="manage-storage"
        className="storage-manage"
        tone="primary"
        label={translate('storage.manage')}
        disabled={isBlocked}
        onPress={actions.manageStorage}
      />
      <Box aria-live="polite">
        {isBlocked && (
          <Typography component="p" variant="body2" className="storage-combat">
            {translate('storage.combat')}
          </Typography>
        )}
      </Box>
    </>
  )
}
