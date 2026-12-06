export async function installStorageWorkerBootstrap(page) {
  await page.addInitScript(() => {
    const NativeWorker = globalThis.Worker
    globalThis.Worker = class TracedStorageWorker extends NativeWorker {
      constructor(source, options) {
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
        const queued = []
        const send = this.postMessage.bind(this)
        this.postMessage = (...args) => queued.push(args)
        globalThis.Worker = NativeWorker
        globalThis.startTracedStorageWorker = () =>
          new Promise((resolve) => {
            const ready = ({ data }) => {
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

export async function startStorageWorkerScript(page, collector) {
  await collector.ready
  await page.evaluate(() => globalThis.startTracedStorageWorker())
}
