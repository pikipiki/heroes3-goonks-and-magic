import {
  Stack,
  Typography,
  Alert,
  Chip,
  LinearProgress,
} from '../../../components/material/components.mjs'
import { useGameMessage, Action } from '../shared.js'
import type { ReactElement } from 'react'
import type { StorageUsageProps } from './StorageUsage.types'

const BYTES_PER_MEBIBYTE = 1024 * 1024

const PERCENT_SCALE = 100

export function StorageUsage({
  used,
  total,
  downloadProgress,
  busy = false,
  offlineReady,
  onDownload,
  onRepair,
  error,
}: StorageUsageProps): ReactElement {
  const translate = useGameMessage(),
    format = (bytes: number): string =>
      new Intl.NumberFormat(translate('gameComponents.enUs'), {
        maximumFractionDigits: 1,
      }).format(bytes / BYTES_PER_MEBIBYTE) +
      ' ' +
      translate('gameComponents.mb'),
    percent =
      total > 0
        ? Math.max(0, Math.min(PERCENT_SCALE, (used / total) * PERCENT_SCALE))
        : 0
  return (
    <Stack data-game-component="storage" sx={{ gap: 1.5 }}>
      <Typography>
        {translate('gameComponents.storageUsed')} : {format(used)}
        {total > 0 && ' / ' + format(total)}
      </Typography>
      <LinearProgress
        variant="determinate"
        value={percent}
        aria-label={translate('gameComponents.storageUsage')}
      />
      <Chip
        label={
          offlineReady
            ? translate('gameComponents.availableOffline')
            : translate('gameComponents.connectionRequired')
        }
      />
      {downloadProgress != null && (
        <LinearProgress
          variant="determinate"
          value={Math.max(0, Math.min(PERCENT_SCALE, downloadProgress))}
          aria-label={translate('gameComponents.download')}
        />
      )}
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        <Action primary onClick={onDownload} disabled={busy}>
          {translate('gameComponents.download2')}
        </Action>
        <Action onClick={onRepair} disabled={busy}>
          {translate('gameComponents.verifyFiles')}
        </Action>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
    </Stack>
  )
}
