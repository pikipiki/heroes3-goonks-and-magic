import type * as Jsdom from 'jsdom'

export type LoadJsdom = (name: 'jsdom') => typeof Jsdom
