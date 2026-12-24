import { closestTarget } from './closest-target.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { createAccordion, renderMarkup } from './ui/material-components.mjs'
import { disposeMaterialRoot, syncMaterialFields } from './ui/mui-runtime.mjs'
import { createScrollAnchor } from './ui/scroll-anchor.mjs'
import {
  firstRuleTexts,
  introductionText,
  ruleMarkup,
  statusText,
  wogPanelMarkup,
  wogRuleCount,
} from './wog-options-markup.mjs'
const elementIn = (root, selector) =>
  required(root.querySelector(selector), `WoG options ${selector}`)
function paintRule(field, chosen, disabled) {
  if (field.disabled !== disabled) field.disabled = disabled
  for (const input of field.querySelectorAll('input')) {
    const checked = Number(input.value) === chosen
    if (input.checked !== checked) input.checked = checked
    if (input.disabled !== disabled) input.disabled = disabled
  }
}
function translateForm(form, fields) {
  elementIn(form, '.lobby-panel-body > p').textContent = introductionText()
  const texts = firstRuleTexts(fields.length)
  for (const [index, field] of fields.entries()) {
    const { title, help, labels } = required(texts[index], 'WoG rule')
    elementIn(field, 'legend').textContent = title
    elementIn(field, 'p').textContent = help
    const captions = field.querySelectorAll('.ui-radio-label')
    for (const [order, caption] of captions.entries())
      caption.textContent = required(labels[order], 'WoG choice label')
  }
}
function paintStatus(form, { pending, error }) {
  const status = elementIn(form, '[role=status]')
  const message = error || statusText(pending !== null)
  if (status.textContent !== message) status.textContent = message
  const busy = String(pending !== null)
  if (form.getAttribute('aria-busy') !== busy)
    form.setAttribute('aria-busy', busy)
}
function createFields() {
  const fields = []
  let language = null
  return {
    forget() {
      fields.length = 0
    },
    resize(form, length) {
      for (const field of fields.splice(length)) {
        disposeMaterialRoot(field, false)
        field.remove()
      }
      const container = elementIn(form, '.wog-rules')
      for (let index = fields.length; index < length; index++) {
        const field = document.createElement('fieldset')
        renderMarkup(field, ruleMarkup(index))
        fields.push(field)
        container.append(field)
        language = null
      }
    },
    translate(form) {
      if (language === getLanguage()) return
      language = getLanguage()
      translateForm(form, fields)
    },
    paint({ choices, blocked, pending }) {
      const disabled = blocked || pending !== null
      for (const [index, field] of fields.entries()) {
        const chosen = pending?.index === index ? pending.value : choices[index]
        paintRule(field, chosen, disabled)
      }
    },
  }
}
export function createWogOptionsPanel(menu, choose) {
  const fields = createFields()
  let host
  let mounted
  let expanded = false
  function unmount(preserveHost) {
    if (mounted) {
      expanded = mounted.form.open
      mounted.events.abort()
      disposeMaterialRoot(mounted.host, false)
      fields.forget()
      mounted = undefined
    }
    if (preserveHost) return
    host?.remove()
    host = undefined
  }
  function mount() {
    const parent = elementIn(menu, '.lobby-extra-options')
    if (host?.parentElement !== parent) unmount(false)
    const form = createAccordion({
      parent,
      existingHost: host,
      className: 'wog-options lobby-panel',
      open: !!host && expanded,
      markup: wogPanelMarkup,
    })
    host = required(form.parentElement, 'WoG options host')
    const events = new AbortController()
    form.addEventListener(
      'change',
      (event) => {
        const input = closestTarget(event, 'input[data-wog-option]')
        if (!input || input.disabled) return
        const index = Number(input.dataset['wogOption'])
        choose({ index, value: Number(input.value) })
      },
      { signal: events.signal },
    )
    return { host, form, events, anchor: createScrollAnchor(form) }
  }
  return {
    unmount,
    beginAnchor: () => mounted?.anchor.begin(),
    paint(view) {
      if (!mounted?.form.isConnected) mounted = mount()
      const { form, anchor } = mounted
      fields.resize(form, Math.min(view.choices.length, wogRuleCount))
      const busy = String(view.pending !== null)
      const feedbackChanged = form.getAttribute('aria-busy') !== busy
      if (feedbackChanged) anchor.begin()
      fields.translate(form)
      fields.paint(view)
      syncMaterialFields(form)
      paintStatus(form, view)
      if (feedbackChanged) anchor.restore()
    },
  }
}
