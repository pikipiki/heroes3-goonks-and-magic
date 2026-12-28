import { translate } from './i18n.mjs'
import { required } from './required-value.mjs'
import { createStorageCleanup } from './storage-cleanup.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { showStorage } from './ui/mui-runtime.mjs'

const { state, actions, refresh } = createStorageCleanup()
const root = required(
  document.querySelector<HTMLElement>('#storage-manager'),
  'storage page',
)

document.title = translate(document.title)
showStorage(root, { state, actions, hostname: location.hostname })
useScreenComponents(root)
void refresh()
