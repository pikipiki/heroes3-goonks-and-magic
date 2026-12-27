import { AssetDownloadRow } from '../../components/loading/AssetDownloadRow/AssetDownloadRow'
import { renderScreen } from '../../ui/runtime.mjs'

import type { AssetDownloadRowProps } from '../../components/loading/AssetDownloadRow/AssetDownloadRow.types'

export function showAssetDownloads(
  list: Element,
  files: readonly AssetDownloadRowProps[],
): void {
  renderScreen(
    list,
    <>
      {files.map(({ filename, fullPath, progressLabel }, position) => {
        const rowKey = `${fullPath}-${position}`

        return (
          <AssetDownloadRow
            key={rowKey}
            filename={filename}
            fullPath={fullPath}
            progressLabel={progressLabel}
          />
        )
      })}
    </>,
  )
}
