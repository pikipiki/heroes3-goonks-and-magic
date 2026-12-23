import assert from 'node:assert/strict'
import {
  battleOf,
  comesBack,
  defend,
  hostedSeats,
  playHostedMatch,
  restartServer,
  returnsToTurn,
  rival,
} from './hosted-battle-steps.mjs'
import {
  action,
  actionsOf,
  guard,
  hero,
  myTurn,
  pointTo,
  reachPlacement,
} from './native-battle-steps.mjs'
import { buildScenario } from './native-scenario.mjs'

const kinds = (process.env.TEST_BROWSER ?? 'chromium,webkit').split(',')
const hostSeat = 0
const computerSeat = {
  players: {
    ...hostedSeats.players,
    blue: { ...hostedSeats.players.blue, canPlay: 'AIOnly' },
  },
}
const facing = (name, own, opposing) =>
  buildScenario(
    name,
    {
      goonkHero: hero(own),
      trainingGuard: {
        ...rival,
        ...hero(opposing, { type: 'core:orrin', owner: 'blue' }),
        x: guard(1).x,
      },
    },
    computerSeat,
  )
const attacked = facing(
  'Hosted Computer',
  [['pikeman', 60]],
  [['halberdier', 40]],
)
const attacking = facing(
  'Hosted Ambush',
  [['pikeman', 60]],
  [['blackDragon', 3]],
)

const besieged = buildScenario(
  'Hosted Siege',
  {
    goonkHero: { ...hero([['pikeman', 60]]), x: 18, y: 25 },
    enemyTown: {
      x: 22,
      y: 25,
      options: { army: [{ type: 'core:archer', amount: 60 }] },
    },
  },
  computerSeat,
)

async function leavesTurnToComputer(game, engine) {
  engine.pauseComputer()
  await actionsOf(game.page)
    .getByRole('button', { name: /Defend$/u })
    .tap()
  return game.reach('The turn of the computer', ({ canAct }) => !canAct)
}

async function fightsComputer(games, match, target) {
  const [creator] = games
  const { host, engine } = match
  await reachPlacement(creator, target)
  await myTurn(creator)
  await returnsToTurn(creator, hostSeat, host, 'own turn')
  await leavesTurnToComputer(creator, engine)
  await comesBack(creator, hostSeat, host)
  await creator.reach('The battle again', ({ mode }) => mode === 'battle')
  assert(!creator.state().canAct, 'The computer still has the turn')
  engine.wakeComputer()
  await myTurn(creator)
  await returnsToTurn(creator, hostSeat, host, 'after the computer')
  const before = battleOf(creator.state())
  await restartServer(games, match)
  assert.deepEqual(battleOf(await myTurn(creator)), before, 'After a restart')
  await leavesTurnToComputer(creator, engine)
  await restartServer(games, match)
  await myTurn(creator)
  while (creator.state().mode === 'battle') await defend(creator)
}

const besiegesComputer = (games, match) =>
  fightsComputer(games, match, pointTo(20, 25))

async function suffersAttack(games, match) {
  const [creator] = games
  const { host } = match
  await action(creator.page, 'End turn').tap()
  await myTurn(creator)
  await returnsToTurn(creator, hostSeat, host, 'attacked by the computer')
  await defend(creator)
  await returnsToTurn(creator, hostSeat, host, 'later in the attack')
  await restartServer(games, match)
  await creator.reach(
    'The match after a restart',
    ({ mode, towns }) => mode === 'map' && Boolean(towns),
  )
}

const computer = {
  guests: 0,
  computerClient:
    process.env.GOONK_COMPUTER_CLIENT ??
    process.env.GOONK_MATCH_SERVER?.replace(/vcmiserver$/u, 'vcmiclient'),
}
for (const kind of kinds) {
  await playHostedMatch(kind, attacked, fightsComputer, computer)
  console.log(`PASS ${kind} returns to a battle against the computer`)
  await playHostedMatch(kind, besieged, besiegesComputer, computer)
  console.log(`PASS ${kind} returns to a siege against the computer`)
  await playHostedMatch(kind, attacking, suffersAttack, computer)
  console.log(`PASS ${kind} returns to a battle started by the computer`)
}
