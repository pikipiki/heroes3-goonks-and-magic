import { useSyncExternalStore } from 'react'
import { readMessage } from '../i18n/messages'
import { useScreenServices } from '../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { MessageKey } from '../i18n/messages'

export function useTranslation(): (key: MessageKey) => string {
  const { language } = useScreenServices()
  const current = useSyncExternalStore(language.subscribe, language.read)
  return (key) => readMessage(key, current)
}
