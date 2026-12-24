import '../../dom-environment.mjs'
import { speak } from '../../dom-inputs.mjs'
import { createRandom, oddValues, sample } from '../../inputs.mjs'

const texts = [...oddValues, 'Attack', '<b>"&\'</b>', "l'or & <l'argent>"]
const flags = [true, false, undefined, null, 0, 1]
const labels = [
  'Back',
  ' ← Retour ',
  '↩Cancel',
  'annuler',
  'Annuler tout',
  'Attack',
  '',
]
const classes = ['', 'primary', 'ui-button primary', 'other']
const button = {
  label: texts,
  attributes: ['', 'data-go="1"', undefined],
  variant: texts,
  icon: texts,
  iconSrc: texts,
  disabled: flags,
}
const choice = {
  value: texts,
  label: texts,
  iconSrc: texts,
  attributes: ['', 'data-pick', undefined],
  disabled: flags,
  checked: flags,
}
const fields = {
  buttonContentMarkup: button,
  buttonMarkup: button,
  iconButtonMarkup: button,
  screenHeaderMarkup: {
    title: texts,
    titleId: texts,
    subtitle: texts,
    closeAttributes: ['', 'data-close', undefined],
    closeLabel: texts,
  },
  noticeMarkup: { message: texts, tone: ['info', 'error', ...texts] },
}

function decorate(module, random) {
  const element = document.createElement(random.pick(['button', 'a']))
  element.className = random.pick(classes)
  element.textContent = random.pick(labels)
  const options = sample({ icon: flags, variant: texts }, random)
  const result = random.next(4)
    ? module.decorateButton(element, options)
    : module.decorateButton(element)
  return [result === element, element.outerHTML]
}

function radios(module, random) {
  const options = sample(
    { name: texts, label: texts, labelledBy: texts, className: texts },
    random,
  )
  const choices = Array.from({ length: random.next(4) }, () =>
    sample(choice, random),
  )
  return module.radioChoicesMarkup(
    random.next(6) ? { ...options, choices } : options,
  )
}

const drawings = {
  decorate,
  radios,
  text: (module, random) => [
    module.uiText(random.pick(texts), random.pick(texts)),
    module.escapeUI(random.pick(texts)),
    module.actionDockMarkup(random.pick(texts)),
  ],
}
for (const [name, choices] of Object.entries(fields))
  drawings[name] = (module, random) => module[name](sample(choices, random))

export default function* primitivesCases() {
  for (const name of [...Object.keys(fields), 'radioChoicesMarkup'])
    for (const value of [undefined, null, {}])
      yield [`${name} ${value}`, (module) => module[name](value)]
  for (const [name, draw] of Object.entries(drawings))
    for (let seed = 1; seed <= 500; seed++)
      yield [
        `${name} ${seed}`,
        (module) => {
          const random = createRandom(seed)
          speak(random)
          return draw(module, random)
        },
      ]
}
