const ENGLISH_CATALOGUE = 'goonk-hosting-messages-en'
const CATALOGUE_ATTRIBUTE = 'name'
const HTML_MEDIA_TYPE = 'text/html'

export function installHostingMessages(
  markup: string,
  englishCatalogue: string | null | undefined,
): HTMLMetaElement[] {
  const parsedPage = new DOMParser().parseFromString(markup, HTML_MEDIA_TYPE)
  const messages: HTMLMetaElement[] = []

  for (const element of parsedPage.head.children) {
    if (!(element instanceof HTMLMetaElement)) {
      continue
    }

    if (element.getAttribute(CATALOGUE_ATTRIBUTE) === ENGLISH_CATALOGUE) {
      if (englishCatalogue === null) {
        continue
      }

      if (englishCatalogue !== undefined) {
        element.content = englishCatalogue
      }
    }

    messages.push(element)
  }

  document.head.append(...messages)

  return messages
}
