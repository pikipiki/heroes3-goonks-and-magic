import type { Page } from 'playwright-core'

import type {
  StorageWorkerBootstrapReply,
  StorageWorkerCollector,
  StorageWorkerMessage,
} from './storage-worker-bootstrap.types.mjs'

export async function installStorageWorkerBootstrap(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const NativeWorker = globalThis.Worker
    globalThis.Worker = class TracedStorageWorker extends NativeWorker {
      declare postMessage: (...message: StorageWorkerMessage) => void

      constructor(source: string | URL, options?: WorkerOptions) {
        const code = `
          self.onmessage = ({ data }) => {
            importScripts(data.storageSource);
            self.postMessage({ storageSourceReady: true });
          };
        `
        const bootstrap = URL.createObjectURL(
          new Blob([code], { type: 'text/javascript' }),
        )
        super(bootstrap, options)
        const queued: StorageWorkerMessage[] = []
        const send = this.postMessage.bind(this)
        this.postMessage = (...args: StorageWorkerMessage) => queued.push(args)
        globalThis.Worker = NativeWorker
        globalThis.startTracedStorageWorker = () =>
          new Promise<void>((resolve) => {
            const ready = ({
              data,
            }: MessageEvent<StorageWorkerBootstrapReply>): void => {
              if (!data.storageSourceReady) return
              this.removeEventListener('message', ready)
              this.postMessage = send
              URL.revokeObjectURL(bootstrap)
              for (const message of queued) send(...message)
              resolve()
            }
            this.addEventListener('message', ready)
            send({ storageSource: String(source) })
          })
      }
    }
  })
}

export async function startStorageWorkerScript(
  page: Page,
  collector: StorageWorkerCollector,
): Promise<void> {
  await collector.ready
  await page.evaluate(() => globalThis.startTracedStorageWorker())
}
