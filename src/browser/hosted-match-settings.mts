import type { HostedCastles } from './hosted-castles.mjs'
import type { HostedScenario } from './hosted-match-catalogue.mjs'
import type { HostedForm } from './hosted-match-form.mjs'

function drawFactions(
  factions: readonly (number | null)[],
  { castles }: HostedScenario,
) {
  return factions.map((faction, seat) => {
    const choices = castles?.[seat]
    if (faction !== null || !choices?.length) return faction

    return choices[Math.floor(Math.random() * choices.length)]?.id
  })
}

export function createMatchSettings() {
  let previous: string | undefined
  let body = ''

  return {
    forget() {
      previous = undefined
    },
    prepare(
      { players, cheats, timerField, timer }: HostedForm,
      castles: HostedCastles,
      scenario: HostedScenario,
    ) {
      const settings = {
        players: Number(players.value),
        scenario: scenario.id,
        cheatsAllowed: cheats.checked,
        ...(scenario.seats ? { humanSeats: castles.humanSeats } : {}),
        ...(timerField.parentNode ? { turnMinutes: Number(timer.value) } : {}),
        factions: castles.factions,
      }
      const signature = JSON.stringify(settings)
      if (signature !== previous) {
        body = JSON.stringify({
          ...settings,
          factions: drawFactions(settings.factions, scenario),
          requestId: crypto.randomUUID(),
          codeFormat: 'room',
        })
        previous = signature
      }

      return {
        body,
        humans: settings.humanSeats?.length ?? settings.players,
      }
    },
  }
}
