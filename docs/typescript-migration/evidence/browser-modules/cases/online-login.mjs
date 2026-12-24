import { dialogCases } from '../dialog-inputs.mjs'
import { describe, onStage } from '../dom-inputs.mjs'
import { combinations } from '../inputs.mjs'

const names = ['Player1', ' Player1 ', 'abc', 'Orrin!', '', 'a'.repeat(21)]

const createState = ({ next, pick }) => ({
  mode: next(7) ? 'online-login' : 'menu',
  onlineHasAccount: pick([undefined, false, false, true]),
  onlinePending: pick([undefined, false, false, true]),
  onlineStatus: pick([undefined, '', 'Refused & <b>']),
})

function createEngine({ pick }, journal) {
  const memory = new Uint8Array(200)
  return pick([
    undefined,
    {},
    ...Array.from({ length: 5 }, () => ({
      HEAPU8: memory,
      _malloc: (size) => {
        journal.push(['reserve', size])
        return pick([0, 16, 16, 16])
      },
      _free: (pointer) => journal.push(['release', pointer]),
      _vcmiOnlineLogin: (pointer, length) =>
        journal.push([
          'login',
          length,
          [...memory.slice(pointer, pointer + 9)],
        ]),
    })),
  ])
}

const submit = () =>
  document
    .querySelector('form')
    ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

const scenario = {
  markup: '<section><div class="mobile-play"></div></section>',
  globals(random, journal) {
    window.Module = createEngine(random, journal)
    return {}
  },
  create(module, { stage, command, note, random }) {
    const login = module.createOnlineLogin(
      stage.querySelector('section'),
      command,
    )
    let state = {}
    return {
      report: () => note('active', login.active),
      refresh: (next) => {
        state = next ?? state
        login.update(state)
      },
      write: () => {
        const input = document.querySelector('[data-online-name]')
        if (input) input.value = random.pick(names)
      },
    }
  },
  start: (dialog, random) => [
    () => dialog.refresh({ ...createState(random), mode: 'online-login' }),
    () => dialog.write(),
  ],
  finish: (dialog) => dialog.refresh({ mode: 'map' }),
  steps: (dialog, random) => [
    () => dialog.refresh(),
    () => dialog.refresh(createState(random)),
    () => dialog.refresh(createState(random)),
    () => dialog.write(),
    () => dialog.write(),
    () => dialog.report(),
    () => submit(),
    () => submit(),
    () => submit(),
  ],
}

const screens = {
  deployment:
    '<div class="troop-deployment-page"><button data-deploy-back></button><input data-target></div>',
  bareDeployment:
    '<div class="troop-deployment-page"></div><input data-target>',
  hiddenDeployment:
    '<div class="troop-deployment-page" hidden></div><input data-target>',
  dock: '<div class="hero-army-dock-tools"><button data-target></button></div>',
  media:
    '<dialog class="campaign-media-viewer" open></dialog><input data-target>',
  login: '<div class="online-login"><input data-online-name data-target></div>',
  hiddenLogin:
    '<div class="online-login" hidden><input data-online-name data-target></div>',
  lobby:
    '<div class="online-lobby"><input data-online-player-search data-target></div>',
  menu: '<dialog id="game-menu" open><input data-hosted-seat-code data-target></dialog>',
  campaign:
    '<div class="dialog-presentation"><div class="campaign-dialog-form"><input data-target></div></div>',
  thumbnail:
    '<div class="dialog-presentation"><button class="campaign-media-thumbnail" data-target></button></div>',
  other: '<input data-target>',
  nothing: '<p data-target></p>',
}

function pressKey(module, screen, { type, key }) {
  const markup = `<div id="mobile-app">${screens[screen]}</div>`
  return onStage(markup, (stage) => {
    const journal = []
    const listeners = []
    const host = {
      document,
      addEventListener: (...listener) => listeners.push(listener),
    }
    module.guardOnlineNameKeyboard(host)
    for (const [name, listener, options] of listeners) {
      journal.push([name, options])
      stage.addEventListener(name, listener, options)
      stage.addEventListener(name, () => journal.push('reached'), options)
    }
    stage
      .querySelector('[data-deploy-back]')
      ?.addEventListener('click', () => journal.push('back'))
    const target = stage.querySelector('[data-target]')
    target.focus()
    const event = new KeyboardEvent(type, {
      key,
      bubbles: true,
      cancelable: true,
    })
    target.dispatchEvent(event)
    return [journal, event.defaultPrevented, describe(stage)]
  })
}

export default function* loginCases() {
  for (const screen of Object.keys(screens))
    for (const press of combinations({
      type: ['keydown', 'keypress', 'keyup'],
      key: ['Enter', ' ', 'Escape', 'a'],
    }))
      yield [
        `${screen} ${press.type} ${press.key}`,
        (module) => pressKey(module, screen, press),
      ]
  yield* dialogCases(250, scenario)()
}
