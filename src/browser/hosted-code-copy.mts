import {
  createUIElement,
  createUIField,
  type MaterialField,
} from './ui/material-components.mjs'

const french = {
  copy: 'Copier mon code personnel',
  help: 'Pour reprendre ta place sur un autre appareil. Garde ce code pour toi.',
  field: 'Code personnel de reprise',
  copied: 'Code personnel copié.',
  selected: 'Copie le code sélectionné.',
}

const english: typeof french = {
  copy: 'Copy my personal code',
  help: 'Use this to resume your seat on another device. Keep this code private.',
  field: 'Personal resume code',
  copied: 'Personal code copied.',
  selected: 'Copy the selected code.',
}

function createCodeField(label: string) {
  const field = createUIField({ type: 'text' })
  const { input } = field
  input.readOnly = true
  input.spellcheck = false
  input.autocomplete = 'off'
  input.dir = 'ltr'
  input.setAttribute('aria-label', label)

  return field
}

function createWidget(text: typeof french) {
  const element = document.createElement('div')
  element.className = 'hosted-personal-code'
  const button = createUIElement('button')
  button.type = 'button'
  button.dataset.nativeClick = ''
  button.textContent = text.copy
  const help = document.createElement('small')
  help.textContent = text.help
  const status = document.createElement('small')
  status.setAttribute('role', 'status')
  element.append(button, help, status)

  return { element, button, status }
}

export function createHostedCodeCopy(useFrench: boolean) {
  const text = useFrench ? french : english
  const { element, button, status } = createWidget(text)
  let code = ''
  let revision = 0
  let fallback: MaterialField | undefined

  function removeFallback() {
    if (!fallback) return

    fallback.input.value = ''
    fallback.element.remove()
    fallback = undefined
  }

  function showFallback() {
    if (!fallback) {
      fallback = createCodeField(text.field)
      element.insertBefore(fallback.element, status)
    }

    fallback.input.value = code
    fallback.input.focus()
    fallback.input.select()
  }

  function setCode(value = '') {
    if (value === code) return

    code = value
    revision++
    status.textContent = ''
    removeFallback()
  }

  async function copy() {
    if (!code) return

    const attempt = ++revision
    try {
      await navigator.clipboard.writeText(code)
      if (attempt !== revision) return

      removeFallback()
      status.textContent = text.copied
    } catch {
      if (attempt !== revision || !element.isConnected) return

      showFallback()
      status.textContent = text.selected
    }
  }

  return { element, button, setCode, copy }
}
