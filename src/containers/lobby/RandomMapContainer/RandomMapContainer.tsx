import { useState } from 'react'
import {
  FEWEST_PLAYERS,
  MAP_SIZES,
  MOST_PLAYERS,
  readMapDraft,
  withPlayers,
} from '../../../browser/random-map-draft.mjs'
import { CheckboxSetting } from '../../../components/setup/CheckboxSetting/CheckboxSetting'
import { CounterSetting } from '../../../components/setup/CounterSetting/CounterSetting'
import { RadioSetting } from '../../../components/setup/RadioSetting/RadioSetting'
import { SetupDisclosure } from '../../../components/setup/SetupDisclosure/SetupDisclosure'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type {
  RandomMapContainerProps,
  SizeChoice,
} from './RandomMapContainer.types'

const MAP_PICTURE = './web/h3-theme/adventure-map.svg'
const SIZES: readonly SizeChoice[] = [
  { size: MAP_SIZES.small, name: 'randomMap.small' },
  { size: MAP_SIZES.medium, name: 'randomMap.medium' },
  { size: MAP_SIZES.large, name: 'randomMap.large' },
  { size: MAP_SIZES.extraLarge, name: 'randomMap.extraLarge' },
]

export function RandomMapContainer({
  generating,
  disabled,
  onGenerate,
}: RandomMapContainerProps): ReactNode {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(readMapDraft)
  const translate = useTranslation()

  return (
    <SetupDisclosure
      className="custom-game-options lobby-panel"
      title={translate('randomMap.title')}
      open={open}
      onToggle={setOpen}
    >
      <Box className="lobby-panel-body">
        <Typography component="p" variant="body2" className="lobby-help">
          {translate('randomMap.help')}
        </Typography>
        <CounterSetting
          name="players"
          title={translate('randomMap.players')}
          unit={translate('randomMap.playersUnit')}
          lessLabel={translate('randomMap.fewerPlayers')}
          moreLabel={translate('randomMap.morePlayers')}
          value={draft.players}
          lowest={FEWEST_PLAYERS}
          highest={MOST_PLAYERS}
          disabled={generating}
          onChange={(players) => setDraft(withPlayers(draft, players))}
        />
        <CounterSetting
          name="humans"
          title={translate('randomMap.humans')}
          unit={translate('randomMap.humansUnit')}
          lessLabel={translate('randomMap.fewerHumans')}
          moreLabel={translate('randomMap.moreHumans')}
          value={draft.humans}
          lowest={1}
          highest={draft.players}
          disabled={generating}
          onChange={(humans) => setDraft({ ...draft, humans })}
        />
        <RadioSetting
          name="size"
          title={translate('randomMap.size')}
          choices={SIZES.map(({ size, name }) => ({
            value: size,
            label: translate(name),
            icon: MAP_PICTURE,
          }))}
          value={draft.size}
          disabled={generating}
          onChoose={(size) => setDraft({ ...draft, size })}
        />
        <CheckboxSetting
          label={translate('randomMap.underground')}
          checked={draft.underground}
          disabled={generating}
          onChange={(underground) => setDraft({ ...draft, underground })}
        />
        <Typography component="p" variant="body2" className="lobby-help">
          {translate('randomMap.note')}
        </Typography>
        <Button
          type="button"
          className="primary ui-button"
          data-ui-variant="filled"
          variant="contained"
          aria-busy={generating}
          disabled={disabled}
          onClick={() => onGenerate(draft)}
        >
          {translate('randomMap.generate')}
        </Button>
      </Box>
    </SetupDisclosure>
  )
}
