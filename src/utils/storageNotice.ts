import { formatStorage } from '../browser/game-storage.mjs'
import { fillMessage } from './gameText'
import type { StorageNotice } from '../browser/storage-cleanup.types.mjs'
import type { Wording } from './gameText.types'

export function storageNotice(
  notice: StorageNotice,
  { language, translate }: Wording,
): string {
  switch (notice.kind) {
    case 'none':
      return ''
    case 'refused':
      return notice.reason
    case 'cleared':
      return fillMessage(
        translate('storage.cleared'),
        formatStorage(notice.bytes, language),
      )
    case 'progress':
      return `${translate('storage.clearing')} ${notice.count} / ${notice.total}`
    case 'clearing':
      return translate('storage.clearing')
    case 'temporary':
      return translate('storage.memoryOnly')
    case 'unavailable':
      return translate('storage.unavailable')
  }
}
