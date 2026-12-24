import { createRandom, playSteps } from '../inputs.mjs'

const names = [undefined, null, '', 'A', 'B']

function drawWindow(random) {
  const slot = (number) => ({
    slot: number,
    name: random.pick(names),
    allowed: random.pick([true, true, false, undefined]),
  })
  return {
    picked: random.pick([true, true, true, false]),
    slots: [slot(1), slot(2)],
    backpack: [slot(3), slot(4)].slice(random.next(2)),
  }
}

function drawStep(random) {
  return {
    name: random.pick(['begin', ...Array(7).fill('settle')]),
    source: random.pick([null, 1, 2, 3, 9]),
    destination: { slot: 1 + random.next(4), name: random.pick(names) },
    moving: random.pick(names),
    heroWindow: random.next(8)
      ? drawWindow(random)
      : random.pick([undefined, null]),
  }
}

export default function* artifactSwapCases() {
  const random = createRandom(12)
  for (let index = 0; index < 20000; index++) {
    const heroWindow = drawWindow(random)
    const source = random.next(6)
    yield [
      `slot ${index}`,
      (module) => module.artifactReturnSlot(heroWindow, source),
    ]
  }
  for (let index = 0; index < 10000; index++) {
    const steps = Array.from({ length: 16 }, () => drawStep(random))
    const waiting = drawWindow(random)
    if (index % 3 === 0)
      for (const step of steps.slice(1))
        Object.assign(step, { name: 'settle', heroWindow: waiting })
    yield [
      `sequence ${index}`,
      (module) => {
        const commands = []
        const swap = module.createArtifactSwapReturn((...command) =>
          commands.push(command),
        )
        return [
          playSteps(steps, {
            begin: ({ source, destination, moving }) =>
              swap.begin(source, destination, moving),
            settle: (step) => [swap.settle(step.heroWindow), commands.length],
          }),
          commands,
        ]
      },
    ]
  }
}
