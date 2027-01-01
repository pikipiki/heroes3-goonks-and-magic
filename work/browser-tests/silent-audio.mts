import type {
  SetupPage,
  AudioConnection,
  Destination,
  Ports,
  Connected,
} from './silent-audio.types.mts'
// End-to-end tests are inaudible by default without changing the user's settings
// or disabling the engine's audio graph. Opt in only for an audible audio test.
const prepared = new WeakSet<SetupPage>()
export async function silenceTestAudio(page: SetupPage): Promise<void> {
  if (prepared.has(page) || process.env.GOONK_TEST_AUDIO === '1') return
  prepared.add(page)
  await page.addInitScript(() => {
    const outputs = new WeakMap<BaseAudioContext, GainNode>(),
      connect: AudioConnection | undefined =
        globalThis.AudioNode?.prototype.connect
    if (connect)
      globalThis.AudioNode.prototype.connect = function <
        Target extends Destination,
      >(
        this: AudioNode,
        destination: Target | AudioNode,
        ...args: Ports
      ): Connected<Target> {
        if (destination === this.context.destination) {
          let silent = outputs.get(this.context)
          if (!silent) {
            silent = this.context.createGain()
            silent.gain.value = 0
            connect.call<AudioNode>(silent, destination)
            outputs.set(this.context, silent)
          }
          return connect.call(this, silent, ...args)
        }
        return connect.call(this, destination, ...args)
      }
    const play = globalThis.HTMLMediaElement?.prototype.play
    if (play)
      globalThis.HTMLMediaElement.prototype.play = function (
        this: HTMLMediaElement,
        ...args: []
      ): Promise<void> {
        this.muted = true
        return play.apply(this, args)
      }
  })
}
