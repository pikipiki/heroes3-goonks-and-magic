import filesystem from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parse } from '@babel/parser'
import { traverseFast } from '@babel/types'

type ReadSource = (file: string) => string

const uiModulePattern = /^web\/.*\.mjs$/
const SOURCE_TEST_PATTERN = /\.test\.[jt]sx?$/u
const srcModulePattern = /^src\/.*\.[cm]?[jt]sx?$/
const markupPattern = /(?:createElement\(|innerHTML\s*=|insertAdjacentHTML\()/u
const elementPattern =
  /(?:<(?:button|header|footer|dialog|form)\b|createElement\(['"](?:button|dialog|header|footer)['"])/u
const jsxFilePattern = /\.[jt]sx$/
const jsxElementPattern =
  /<(?:[A-Z][\w.]*|button|header|footer|dialog|form|section|main|div)\b/u
const DIRECT_MARKUP_PATTERN = /(?<!\w)<[a-z][\w-]*(?=[\s/>])|from\s*['"]@mui\//u
const PROJECT_COMPONENT_PATTERN =
  /from\s*['"](?:\.\/|(?:\.\.\/)+(?:components|containers|pages|providers)\/)[^'"]*\/?[A-Z]\w*(?:\.tsx)?['"]/u
const uiImportPattern =
  /from\s*['"][^'"]*(?:\/ui\/(?:material-components|components|primitives|screen|action-dock|menu|heroes-kit|game-components)|\/components\/material\/components)(?:\.[cm]?[jt]sx?)?['"]/u
const muiFilePattern =
  /^(?:src\/ui\/(?:game\/.*\.[jt]sx|heroes-kit\.mjs|fitted-text\.jsx)|src\/components\/game\/.*\.tsx|docs\/design-prototypes\/material3\/(?:design-system\.mjs|component-inventory\.mjs|game-component-examples\.jsx))$/
const nativeJsxPattern = /<[a-z][\w-]*(?:\s|\/?>)/u
const nativeMarkupPattern =
  /\b(?:h|createElement)\s*\(\s*['"][a-z]|\bdocument\.createElement\s*\(|\.innerHTML\s*=|\bcomponent\s*[:=]\s*['"](?:button|input|select|textarea|dialog)['"]/u
const webModulePattern = /^web\/.*\.mjs$/
const nativeButtonPattern = /document\.createElement\(\s*['"]button['"]\s*\)/u
const cssFilePattern = /^(?:web|src)\/.*\.css$/
const themeStylePattern = /^src\/styles\/theme(?:-[a-z]+)?\.mts$/
const importantPattern = /!\s*important\b/iu
const webFilePattern = /^web\//
const NATIVE_RUNTIME_ADAPTERS = new Set([
  'src/browser/ui/render.mts',
  'src/browser/ui/screen-header.mts',
])
const NATIVE_RUNTIME_IMPORT =
  /import\s*\{\s*(?:renderMaterialNodes|createMaterialElement)\s*\}\s*from\s*['"]\.\/mui-runtime\.mjs['"]/u

function isUiModule(path: string): boolean {
  return (
    (uiModulePattern.test(path) && !path.startsWith('web/ui/')) ||
    (srcModulePattern.test(path) &&
      !SOURCE_TEST_PATTERN.test(path) &&
      !path.startsWith('src/ui/') &&
      !path.startsWith('src/components/material/'))
  )
}

function composesProjectComponents(path: string, source: string): boolean {
  return (
    path.startsWith('src/') &&
    (path.startsWith('src/providers/') ||
      PROJECT_COMPONENT_PATTERN.test(source)) &&
    !DIRECT_MARKUP_PATTERN.test(source)
  )
}

export function requiresUiLibrary(path: string, source: string): boolean {
  return (
    isUiModule(path) &&
    ((markupPattern.test(source) && elementPattern.test(source)) ||
      (jsxFilePattern.test(path) &&
        jsxElementPattern.test(source) &&
        !composesProjectComponents(path, source)))
  )
}

export function importsUiLibrary(source: string, path = ''): boolean {
  const hasSharedRuntime =
    NATIVE_RUNTIME_ADAPTERS.has(path) && NATIVE_RUNTIME_IMPORT.test(source)

  return hasSharedRuntime || uiImportPattern.test(source)
}

function hasNativeJsx(source: string): boolean {
  const syntax = parse(source, {
    sourceType: 'module',
    plugins: ['jsx', 'typescript'],
  })
  let found = false
  traverseFast(syntax, (node) => {
    if (node.type !== 'JSXOpeningElement') {
      return
    }

    const tag = node.name
    if (tag.type === 'JSXIdentifier' && /^[a-z]/u.test(tag.name)) {
      found = true
    }
  })

  return found
}

export function muiOnlyViolations(
  files: readonly string[],
  read: ReadSource,
): string[] {
  return files
    .filter((file) => muiFilePattern.test(file))
    .filter((file) => {
      const source = read(file)

      if (nativeMarkupPattern.test(source)) {
        return true
      }

      return (
        nativeJsxPattern.test(source) &&
        (!file.endsWith('.tsx') || hasNativeJsx(source))
      )
    })
}

export function nativeActionViolations(
  files: readonly string[],
  read: ReadSource,
): string[] {
  return files
    .filter(
      (file) => webModulePattern.test(file) && !file.startsWith('web/ui/'),
    )
    .filter((file) => nativeButtonPattern.test(read(file)))
}

export function importantViolations(
  files: readonly string[],
  read: ReadSource,
): string[] {
  return files
    .filter((file) => cssFilePattern.test(file) || themeStylePattern.test(file))
    .filter((file) => importantPattern.test(read(file)))
}

export function violations(
  files: readonly string[],
  read: ReadSource,
): string[] {
  return files.filter((file) => {
    if (!isUiModule(file)) return false

    const source = read(file)

    return requiresUiLibrary(file, source) && !importsUiLibrary(source, file)
  })
}

function runCheck(staged: boolean): void {
  const args = staged
    ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z']
    : ['diff', 'HEAD', '--name-only', '--diff-filter=ACMR', '-z']
  const files = execFileSync('git', args, { encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)

  const read: ReadSource = (file: string) =>
    staged
      ? execFileSync('git', ['show', ':' + file], {
          encoding: 'utf8',
          maxBuffer: 32 * 1024 * 1024,
        })
      : filesystem.readFileSync(file, 'utf8')

  const broken = [
    ...violations(files, read),
    ...muiOnlyViolations(files, read),
    ...nativeActionViolations(files, read),
  ]
  const importantBroken = importantViolations(files, read)
  if (broken.length) {
    console.error(
      'UI : réutilise web/ui/components.mjs avant de créer ou modifier un écran. Consulte docs/ui-components.md.\n' +
        broken.map((file) => ' - ' + file).join('\n'),
    )
    process.exitCode = 1
  }

  if (importantBroken.length) {
    console.error(
      'CSS : !important est interdit. Gère la priorité via les @layer et la spécificité :\n' +
        importantBroken.map((file) => ' - ' + file).join('\n'),
    )
    process.exitCode = 1
  }

  if (
    !broken.length &&
    !importantBroken.length &&
    files.some((file) => webFilePattern.test(file))
  ) {
    console.log(
      'UI : imports de la bibliothèque commune vérifiés. La validation visuelle et les tests mobiles restent nécessaires.',
    )
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  runCheck(process.argv.includes('--staged'))
