export async function collectWorkerCoverage(page) {
  const session = await page.context().newCDPSession(page);
  const requests = new Map();
  const workerReady = Promise.withResolvers();
  let nextId = 0;
  session.on('Target.receivedMessageFromTarget', ({message}) => {
    const reply = JSON.parse(message);
    const request = requests.get(reply.id);
    if (!request) return;
    requests.delete(reply.id);
    if (reply.error) request.reject(new Error(reply.error.message));
    else request.resolve(reply.result);
  });

  async function send(workerSession, method, params = {}) {
    const requestId = ++nextId;
    const request = Promise.withResolvers();
    requests.set(requestId, request);
    try {
      await session.send('Target.sendMessageToTarget', {
        sessionId: workerSession,
        message: JSON.stringify({id: requestId, method, params}),
      });
      return await request.promise;
    } finally {
      requests.delete(requestId);
    }
  }

  session.on('Target.attachedToTarget', ({sessionId, targetInfo}) => {
    const start = async () => {
      const capture = targetInfo.type === 'worker' && targetInfo.url.startsWith('blob:');
      try {
        if (capture) {
          await send(sessionId, 'Profiler.enable');
          await send(sessionId, 'Profiler.startPreciseCoverage', {callCount: true, detailed: true});
        }
      } finally {
        await send(sessionId, 'Runtime.runIfWaitingForDebugger');
      }
      if (capture) workerReady.resolve(sessionId);
    };
    start().catch(workerReady.reject);
  });
  await session.send('Target.setAutoAttach', {autoAttach: true, waitForDebuggerOnStart: true, flatten: false});

  return {
    ready: workerReady.promise,
    async read() {
      const sessionId = await workerReady.promise;
      const {result} = await send(sessionId, 'Profiler.takePreciseCoverage');
      await send(sessionId, 'Debugger.enable');
      const scripts = await Promise.all(result.filter(({url}) => url.startsWith('blob:')).map(async (script) => {
        const {scriptSource} = await send(sessionId, 'Debugger.getScriptSource', {scriptId: script.scriptId});
        return {...script, source: scriptSource};
      }));
      await session.detach();
      return scripts;
    },
  };
}
