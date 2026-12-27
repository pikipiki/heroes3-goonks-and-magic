import { CommanderDockArt } from '../../components/hero/CommanderDockArt/CommanderDockArt'
import { CommanderFactRow } from '../../components/hero/CommanderFactRow/CommanderFactRow'
import { CommanderFactsList } from '../../components/hero/CommanderFactsList/CommanderFactsList'
import { CommanderSummarySpeed } from '../../components/hero/CommanderSummarySpeed/CommanderSummarySpeed'
import { renderScreen } from '../../ui/runtime.mjs'

import type { CommanderDockArtProps } from '../../components/hero/CommanderDockArt/CommanderDockArt.types'
import type {
  CommanderSummaryFact,
  CommanderSummaryName,
} from './mountCommanderSummary.types'

export function showCommanderSummaryName(
  host: Element,
  { name, speedLabel, speedText }: CommanderSummaryName,
): void {
  renderScreen(
    host,
    <>
      {name}
      <CommanderSummarySpeed speedLabel={speedLabel} speedText={speedText} />
    </>,
  )
}

export function showCommanderSummaryFacts(
  host: Element,
  facts: readonly CommanderSummaryFact[],
): void {
  renderScreen(
    host,
    <CommanderFactsList>
      {facts.map(({ field, label, shortLabel, value }) => (
        <CommanderFactRow
          key={field}
          label={label}
          shortLabel={shortLabel}
          value={value}
        />
      ))}
    </CommanderFactsList>,
  )
}

export function showCommanderDockArt(
  host: Element,
  props: CommanderDockArtProps,
): void {
  renderScreen(host, <CommanderDockArt {...props} />)
}
