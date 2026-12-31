import { EventEmitter } from 'node:events'
import { expect, it, vi } from 'vitest'
import { collectWorkerCoverage } from '../../work/browser-tests/worker-coverage.mjs'

import type {
  WorkerCommand,
  Respond,
  WorkerProtocol,
} from './worker-coverage.test.types.mts'

function fakeProtocol(respond: Respond): WorkerProtocol {
  const session = new EventEmitter()
  const detach = vi.fn().mockResolvedValue(undefined)
  const commands: (WorkerCommand & { sessionId: string })[] = []
  const send = vi.fn(
    async (method: string, params: { message: string; sessionId: string }) => {
      if (method !== 'Target.sendMessageToTarget') return

      const command: unknown = JSON.parse(params.message)

      if (typeof command !== 'object' || command === null) {
        throw new Error('Missing worker command')
      }

      if (!('id' in command) || !('method' in command)) {
        throw new Error('Incomplete worker command')
      }

      if (typeof command.method !== 'string') {
        throw new Error('Invalid worker method')
      }

      commands.push({ ...command, sessionId: params.sessionId })

      const response = await respond(command)

      session.emit('Target.receivedMessageFromTarget', {
        message: JSON.stringify({ id: command.id, ...response }),
      })
    },
  )

  Object.assign(session, { detach, send })

  const newCDPSession = vi.fn().mockResolvedValue(session)
  const page = { context: () => ({ newCDPSession }) }

  const attach = (type: string, url: string, sessionId: string) =>
    session.emit('Target.attachedToTarget', {
      targetInfo: { type, url },
      sessionId,
    })

  const unsolicitedReply = (replyId: number) =>
    session.emit('Target.receivedMessageFromTarget', {
      message: JSON.stringify({ id: replyId, result: {} }),
    })

  return {
    page,
    newCDPSession,
    send,
    detach,
    attach,
    commands,
    unsolicitedReply,
  }
}

it('collects only blob worker sources and detaches after reading precise coverage', async () => {
  const ranges = [{ startOffset: 0, endOffset: 14, count: 2 }]
  const blobScript = {
    url: 'blob:example/bridge',
    scriptId: '23',
    functions: [{ functionName: 'writeSave', ranges }],
  }
  const protocol = fakeProtocol(async ({ method }) => {
    if (method === 'Profiler.takePreciseCoverage') {
      return {
        result: { result: [blobScript, { url: 'script.js', scriptId: '24' }] },
      }
    }

    if (method === 'Debugger.getScriptSource') {
      return { result: { scriptSource: 'writeSave()' } }
    }

    return { result: {} }
  })
  const coverage = await collectWorkerCoverage(protocol.page)

  expect(protocol.newCDPSession).toHaveBeenCalledExactlyOnceWith(protocol.page)
  expect(protocol.send).toHaveBeenCalledExactlyOnceWith(
    'Target.setAutoAttach',
    {
      autoAttach: true,
      waitForDebuggerOnStart: true,
      flatten: false,
    },
  )

  protocol.attach('service_worker', 'blob:example/service-worker', 'service')
  protocol.attach('worker', 'https://example.test/worker.js', 'script-worker')
  protocol.unsolicitedReply(200)
  protocol.attach('worker', 'blob:example/bridge', 'bridge')

  expect(await coverage.ready).toBe('bridge')
  expect(await coverage.read()).toEqual([
    { ...blobScript, source: 'writeSave()' },
  ])
  expect(protocol.commands).toEqual([
    {
      id: 1,
      method: 'Runtime.runIfWaitingForDebugger',
      params: {},
      sessionId: 'service',
    },
    {
      id: 2,
      method: 'Runtime.runIfWaitingForDebugger',
      params: {},
      sessionId: 'script-worker',
    },
    { id: 3, method: 'Profiler.enable', params: {}, sessionId: 'bridge' },
    {
      id: 4,
      method: 'Profiler.startPreciseCoverage',
      params: { callCount: true, detailed: true },
      sessionId: 'bridge',
    },
    {
      id: 5,
      method: 'Runtime.runIfWaitingForDebugger',
      params: {},
      sessionId: 'bridge',
    },
    {
      id: 6,
      method: 'Profiler.takePreciseCoverage',
      params: {},
      sessionId: 'bridge',
    },
    { id: 7, method: 'Debugger.enable', params: {}, sessionId: 'bridge' },
    {
      id: 8,
      method: 'Debugger.getScriptSource',
      params: { scriptId: '23' },
      sessionId: 'bridge',
    },
  ])
  expect(protocol.detach).toHaveBeenCalledOnce()
})

it('propagates the error reported while enabling instrumentation for a blob worker', async () => {
  const protocol = fakeProtocol(async ({ method }) =>
    method === 'Profiler.enable'
      ? { error: { message: 'Profiler is unavailable' } }
      : { result: {} },
  )
  const coverage = await collectWorkerCoverage(protocol.page)

  protocol.attach('worker', 'blob:example/failure', 'bridge')

  await expect(coverage.ready).rejects.toThrow('Profiler is unavailable')
  await expect(coverage.read()).rejects.toThrow('Profiler is unavailable')
  expect(protocol.commands.map(({ method }) => method)).toEqual([
    'Profiler.enable',
    'Runtime.runIfWaitingForDebugger',
  ])
})

it('propagates an outer transport failure and ignores a callback after its request is removed', async () => {
  const protocol = fakeProtocol(async () => {
    throw new Error('Target disconnected')
  })
  const coverage = await collectWorkerCoverage(protocol.page)

  protocol.attach('worker', 'blob:example/disconnected', 'bridge')

  await expect(coverage.ready).rejects.toThrow('Target disconnected')

  protocol.unsolicitedReply(1)

  expect(protocol.commands).toHaveLength(2)
})
