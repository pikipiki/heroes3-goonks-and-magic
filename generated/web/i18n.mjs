import { getLanguage, localeSession } from './locale-state.mjs'
export { getLanguage }
const catalogueFiles = ['i18n-dictionary.json', 'i18n-aliases.json']
const translatedAttributes = ['aria-label', 'title', 'placeholder']
const untranslated = 'script,style,code,[translate=no]'
const shortestPhrase = 3
const largestCache = 3000
const engineNames = {
  en: ['Paladin', 'Paladins', 'Shaman', 'Rock', 'Rocks'],
  fr: [
    'Archer squelette',
    'Archers squelettes',
    'Gremlin de Noël',
    'Gremlins de Noël',
  ],
}
const isPhrases = (value) =>
  typeof value === 'object' &&
  value !== null &&
  Object.values(value).every((text) => typeof text === 'string')
async function loadCatalogue(file) {
  const address = `./${file}`
  const response = await fetch(new URL(address, import.meta.url))
  if (!response.ok) throw Error(`Translation catalogue unavailable: ${file}`)
  const catalogue = await response.json()
  if (!isPhrases(catalogue))
    throw Error(`Translation catalogue invalid: ${file}`)
  return catalogue
}
async function loadCatalogues() {
  if (typeof window === 'undefined') return []
  try {
    return await Promise.all(catalogueFiles.map(loadCatalogue))
  } catch (error) {
    console.error('Translation catalogue unavailable', error)
    return []
  }
}
function reversePhrases(catalogue, englishAliases) {
  const reverse = {}
  for (const [french, english] of Object.entries(catalogue))
    reverse[english] ??= french
  for (const [english, french] of Object.entries(englishAliases))
    reverse[english] ??= french
  return reverse
}
function compileRules(source, targets) {
  const values = new Map(Object.entries(source))
  for (const target of targets) values.set(target, target)
  return {
    source,
    protectedText: new Set(targets),
    phrases: [...values]
      .filter(([phrase]) => phrase.length >= shortestPhrase)
      .sort(([one], [two]) => two.length - one.length),
  }
}
const isLetter = (character) => /\p{L}/u.test(character)
const splitsWord = (outside, inside) => isLetter(outside) && isLetter(inside)
function findPhrases(text, { phrases }) {
  const matches = []
  for (const [phrase, value] of phrases) {
    const first = phrase.charAt(0)
    const last = phrase.charAt(phrase.length - 1)
    let offset = text.indexOf(phrase)
    while (offset !== -1) {
      const start = offset
      const end = start + phrase.length
      if (
        !splitsWord(text.charAt(start - 1), first) &&
        !splitsWord(text.charAt(end), last) &&
        !matches.some((match) => start < match.end && end > match.offset)
      )
        matches.push({ offset, end, value })
      offset = text.indexOf(phrase, end)
    }
  }
  return matches.sort((one, two) => one.offset - two.offset)
}
function replacePhrases(text, rules) {
  let result = ''
  let cursor = 0
  for (const { offset, end, value } of findPhrases(text, rules)) {
    result += text.slice(cursor, offset) + value
    cursor = end
  }
  return result + text.slice(cursor)
}
function translateHealthLabel(text, french) {
  const [source, target] = french ? ['HP', 'PV'] : ['PV', 'HP']
  return text.replace(
    new RegExp(`(^|[^\\p{L}\\p{N}_])${source}(?=$|[^\\p{L}\\p{N}_])`, 'gu'),
    (_match, prefix) => prefix + target,
  )
}
export function createTranslator(
  catalogue,
  englishAliases = {},
  literalNames = { en: [], fr: [] },
) {
  const reverse = reversePhrases(catalogue, englishAliases)
  const english = compileRules(catalogue, [
    ...Object.values(catalogue),
    ...Object.keys(englishAliases),
    ...literalNames.en,
  ])
  const french = compileRules(reverse, [
    ...Object.keys(catalogue),
    ...Object.values(englishAliases),
    ...literalNames.fr,
  ])
  return (value, language = 'en') => {
    const text = String(value ?? '')
    const toFrench = language === 'fr'
    const rules = toFrench ? french : english
    if (rules.protectedText.has(text)) return text
    return (
      rules.source[text] ||
      translateHealthLabel(replacePhrases(text, rules), toFrench)
    )
  }
}
const [dictionary = {}, aliases = {}] = await loadCatalogues()
const translateText = createTranslator(dictionary, aliases)
const translateEngineText = createTranslator(dictionary, aliases, engineNames)
export function translate(value, language = getLanguage()) {
  const translator =
    language === localeSession.engineLanguage
      ? translateEngineText
      : translateText
  return translator(value, language)
}
export function setEngineLanguage(value) {
  localeSession.engineLanguage = value
  localeSession.redraw()
}
export function setLanguage(value) {
  const language = value === 'fr' ? 'fr' : 'en'
  localeSession.language = language
  try {
    localStorage.setItem('heroes-goonk.language', language)
  } catch {}
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language
    localeSession.redraw()
    window.dispatchEvent(
      new CustomEvent('goonk-language', { detail: { language } }),
    )
  }
  return language
}
const isText = (node) => node.nodeType === 3
const isElement = (node) => node.nodeType === 1
const originalText = (known, current) =>
  known && known.last === current ? known.raw : current
function createTextLookup() {
  const cache = new Map()
  const lookup = (value) => {
    const key = `${getLanguage()}:${value}`
    const known = cache.get(key)
    if (known !== undefined) return known
    if (cache.size > largestCache) cache.clear()
    const translated = translate(value)
    cache.set(key, translated)
    return translated
  }
  return { lookup, forget: () => cache.clear() }
}
function createTextPainter(lookup) {
  const originals = new WeakMap()
  return (node) => {
    if (node.parentElement?.closest(untranslated)) return
    const raw = originalText(originals.get(node), node.nodeValue)
    const next = lookup(raw)
    originals.set(node, { raw, last: next })
    if (node.nodeValue !== next) node.nodeValue = next
  }
}
function createAttributePainter(lookup) {
  const attributes = new WeakMap()
  return (element) => {
    for (const name of translatedAttributes) {
      if (!element.hasAttribute(name)) continue
      const records = attributes.get(element) ?? new Map()
      attributes.set(element, records)
      const current = element.getAttribute(name)
      const raw = originalText(records.get(name), current)
      const next = lookup(raw)
      records.set(name, { raw, last: next })
      if (next !== current) element.setAttribute(name, next)
    }
  }
}
function createPagePainter(lookup) {
  const paintText = createTextPainter(lookup)
  const paintAttributes = createAttributePainter(lookup)
  const visit = (node) => {
    if (isText(node)) paintText(node)
    else if (isElement(node)) {
      if (node.matches(untranslated)) return
      paintAttributes(node)
      for (const child of node.childNodes) visit(child)
    }
  }
  return visit
}
function observePage(visit) {
  localeSession.pendingStart = false
  if (localeSession.observer) return
  visit(document.body)
  localeSession.observer = new MutationObserver((records) => {
    for (const { type, target, addedNodes } of records)
      if (type === 'childList') for (const node of addedNodes) visit(node)
      else visit(target)
  })
  localeSession.observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: translatedAttributes,
  })
}
function translatePage() {
  localeSession.pendingStart = true
  document.documentElement.lang = getLanguage()
  const { lookup, forget } = createTextLookup()
  const visit = createPagePainter(lookup)
  localeSession.redraw = () => {
    forget()
    visit(document.body)
  }
  const start = () => observePage(visit)
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', start)
  else start()
}
if (
  typeof document !== 'undefined' &&
  !localeSession.observer &&
  !localeSession.pendingStart
)
  translatePage()
