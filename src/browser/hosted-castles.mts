import { factionArtPaths } from './faction-art.mjs'
import {
  castleTexts,
  createChoice,
  createPicker,
  createRecord,
  elementIn,
  renderCard,
  setRole,
} from './hosted-castle-cards.mjs'
import type {
  CastleRecord,
  CastleScenario,
  Faction,
} from './hosted-castle-cards.mjs'
import { required } from './required-value.mjs'
import { useScreenComponents } from './ui/material-components.mjs'

export type { CastleScenario }

function createArtworkCache() {
  const artwork = new Map<string, HTMLImageElement>()

  return (faction: Faction) => {
    for (const url of factionArtPaths(faction)) {
      if (artwork.has(url)) continue

      const image = new Image()
      image.src = url
      artwork.set(url, image)
      void image.decode().catch(() => {})
    }
  }
}

function createCastleChoice(
  picker: HTMLDialogElement,
  texts: ReturnType<typeof castleTexts>,
  warm: (faction: Faction) => void,
) {
  let active: CastleRecord | undefined
  picker.addEventListener('close', () => {
    if (active?.card.isConnected) active.card.focus({ preventScroll: true })
  })

  return {
    reset() {
      if (picker.open) picker.close()

      active = undefined
    },
    open(record: CastleRecord | undefined) {
      if (!record?.button || record.button.disabled) return

      active = record
      elementIn(picker, 'h2').textContent =
        `${texts.text('Choose castle', 'Choisir le château')} · ${texts.colors[record.color]}`
      const buttons = [texts.random, ...record.choices].map((faction) =>
        createChoice(record, faction),
      )
      elementIn(picker, '.lobby-picker-grid').replaceChildren(...buttons)
      picker.showModal()
      elementIn(picker, '.lobby-picker-content').scrollTop = 0
    },
    choose(value: number | null) {
      const record = required(active, 'castle seat')
      if (
        value !== null &&
        !record.choices.some((choice) => choice.id === value)
      )
        return

      record.value = value
      warm(renderCard(record, texts))
      picker.close()
    },
  }
}

const humanSeats = (records: readonly CastleRecord[]) =>
  records
    .filter(
      (record) => record.canBeHuman && record.role?.dataset.role !== 'computer',
    )
    .map((record) => record.color)

function assignHumans(records: readonly CastleRecord[], count: number) {
  if (humanSeats(records).length === count) return

  let remaining =
    count - records.filter((record) => record.canBeHuman && !record.role).length
  for (const { role } of records) {
    if (!role) continue

    setRole(role, remaining > 0 ? 'human' : 'computer')
    remaining--
  }
}

function disableRecords(records: readonly CastleRecord[], pending: boolean) {
  for (const { role, button } of records) {
    if (role)
      for (const choice of role.querySelectorAll('button'))
        choice.disabled = pending

    if (button) button.disabled = pending
  }
}

function changeRole(button: HTMLButtonElement, value: string) {
  const group = required(button.parentElement, 'player type group')
  if (button.disabled || group.dataset.role === value) return false

  setRole(group, value)

  return true
}

export function mountHostedCastles(
  root: Element,
  isFrench: unknown,
  onRosterChange: () => void,
) {
  const texts = castleTexts(isFrench)
  const list = document.createElement('div')
  list.className = 'hosted-castle-list'
  const picker = createPicker(texts.text)
  root.replaceChildren(list, picker)
  useScreenComponents(picker)
  const warm = createArtworkCache()
  const selection = createCastleChoice(picker, texts, warm)
  let records: readonly CastleRecord[] = []

  return {
    update(scenario?: CastleScenario | null) {
      selection.reset()
      const current = scenario ?? {}
      records = (current.castles ?? []).map((_choices, seat) => {
        const record = createRecord(current, seat, picker, texts)
        for (const faction of record.choices) warm(faction)

        warm(renderCard(record, texts))

        return record
      })
      list.replaceChildren(...records.map((record) => record.container))
    },
    setPending: (pending: boolean) => disableRecords(records, pending),
    setHumanCount: (count: number) => assignHumans(records, count),
    get humanSeats() {
      return humanSeats(records)
    },
    get factions() {
      return records.map((record) => record.value)
    },
    activate(button: HTMLButtonElement) {
      const role = button.getAttribute('data-castle-role')
      if (role !== null) {
        if (changeRole(button, role)) onRosterChange()

        return true
      }

      if (button.hasAttribute('data-castle-seat')) {
        selection.open(records[Number(button.dataset.castleSeat)])

        return true
      }

      if (button.hasAttribute('data-castle-close')) {
        picker.close()

        return true
      }

      const choice = button.getAttribute('data-castle-choice')
      if (choice === null || !picker.open) return false

      selection.choose(choice === '' ? null : Number(choice))

      return true
    },
  }
}

export type HostedCastles = ReturnType<typeof mountHostedCastles>
