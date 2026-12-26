import '../../dom-environment.mjs'
import { describe, releaseScreen, send, series } from '../../dom-inputs.mjs'
import { createRandom, sample } from '../../inputs.mjs'

const texts = [undefined, null, '', 'Build', '<b>"&\'</b>', 'two words', 0, 7]
const flags = [true, false, undefined, null, 0, 1, '']

function play(module, seed) {
  const random = createRandom(seed)
  const pressed = []
  const settings = sample(
    {
      className: texts,
      cellClassName: texts,
      captionClassName: texts,
      iconSrc: texts,
      label: texts,
      disabled: flags,
      withCell: flags,
      onClick: [undefined, null, (event) => pressed.push(event.type)],
    },
    random,
  )
  const tile = module.createActionTile(settings)
  document.body.replaceChildren(tile.root)
  const journal = [
    Object.keys(tile),
    tile.root === tile.button,
    tile.root.contains(tile.button),
    describe(tile.root),
  ]
  send(tile.button, 'click')
  tile.button.disabled = !tile.button.disabled
  send(tile.button, 'click')
  journal.push(pressed, describe(tile.root))
  document.body.replaceChildren()
  return journal
}

export default function* actionTileCases() {
  yield [
    'style sheet',
    () =>
      [...document.head.querySelectorAll('link')].map(({ rel, href }) => [
        rel,
        href.split('/').at(-1),
      ])[0],
  ]
  yield ['defaults', (module) => describe(module.createActionTile().root)]
  yield ['null', (module) => module.createActionTile(null)]
  yield* series(250, play)
  yield ['release', (module, address) => releaseScreen(new URL('..', address))]
}
