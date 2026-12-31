import type { Mock } from 'vitest'

export type WorkerCommand = { method: unknown }
export type Respond = (
  command: WorkerCommand,
) => Promise<{ result: object } | { error: { message: string } }>
export type WorkerProtocol = {
  page: { context: () => { newCDPSession: Mock } }
  newCDPSession: Mock
  send: Mock<
    (
      method: string,
      params: { message: string; sessionId: string },
    ) => Promise<void>
  >
  detach: Mock
  attach: (type: string, url: string, sessionId: string) => boolean
  commands: (WorkerCommand & { sessionId: string })[]
  unsolicitedReply: (replyId: number) => boolean
}
