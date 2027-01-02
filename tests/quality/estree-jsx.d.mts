import type {
  Attribute,
  OpeningElement,
  SpreadAttribute,
} from './no-hidden-react-ui.types.mts'

declare module 'estree' {
  interface NodeMap {
    JSXOpeningElement: OpeningElement
    JSXAttribute: Attribute
    JSXSpreadAttribute: SpreadAttribute
  }
}
