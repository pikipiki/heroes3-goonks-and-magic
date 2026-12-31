import type {
  ComparisonRoute,
  RouteObserver,
} from './comparison-route.types.mts'

export const FOREIGN_URL = 'http://elsewhere.test/'
export const NOT_FOUND = 404
export const MISSING = Object.assign(new Error('missing'), { code: 'ENOENT' })

export function comparisonRoute(
  observer: RouteObserver,
  address: string,
  failure?: Error,
  authorization = '',
): ComparisonRoute {
  function readAddress(): string {
    return address
  }

  function headers(): { authorization: string } {
    return { authorization }
  }

  function request(): ReturnType<ComparisonRoute['request']> {
    return { url: readAddress, headers }
  }

  function fulfill(reply: { path?: string }): void {
    if (failure && reply.path) {
      throw failure
    }

    observer.fulfill(reply)
  }

  return { request, fulfill, abort: observer.abort }
}
