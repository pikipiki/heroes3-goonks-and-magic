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

function formatStorageSize(
  bytes: number,
  locale: string,
  unit: string,
): string {
  const size = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
  }).format(bytes / BYTES_PER_MEBIBYTE)

  return `${size} ${unit}`
}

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
  const translate = useGameMessage()
  const locale = translate('gameComponents.enUs')
  const unit = translate('gameComponents.mb')
  const percent =
    total > 0
      ? Math.max(0, Math.min(PERCENT_SCALE, (used / total) * PERCENT_SCALE))
      : 0

  return (
    <Stack data-game-component="storage" sx={{ gap: 1.5 }}>
      <Typography>
        {translate('gameComponents.storageUsed')} :{' '}
        {formatStorageSize(used, locale, unit)}
        {total > 0 && ' / ' + formatStorageSize(total, locale, unit)}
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
