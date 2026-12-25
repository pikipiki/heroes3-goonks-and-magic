function drawFactions(factions, { castles }) {
  return factions.map((faction, seat) => {
    const choices = castles?.[seat]
    if (faction !== null || !choices?.length) return faction
    return choices[Math.floor(Math.random() * choices.length)]?.id
  })
}
export function createMatchSettings() {
  let previous
  let body = ''
  return {
    forget() {
      previous = undefined
    },
    prepare({ players, cheats, timerField, timer }, castles, scenario) {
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
