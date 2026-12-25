import { readMessage } from '../i18n/messages'
import { useLanguage } from './useLanguage'
import type { MessageKey } from '../i18n/messages'

export function useTranslation(): (messageKey: MessageKey) => string {
  const language = useLanguage()

  return (messageKey) => readMessage(messageKey, language)
}
