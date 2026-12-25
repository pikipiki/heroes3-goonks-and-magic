import { createStateStore } from './engine/state-store.mjs'
import { createUIElement } from './ui/material-components.mjs'
import { disposeMaterialRoot, showHostedJoinForm } from './ui/mui-runtime.mjs'
const INITIAL_STATE = { kind: 'invite', pending: false }
export function createJoinField() {
  const field = document.createElement('section')
  field.id = 'hosted-join-panel'
  const host = document.createElement('div')
  field.append(host)
  const alerts = createUIElement('button')
  alerts.type = 'button'
  alerts.dataset.nativeClick = ''
  const status = document.createElement('p')
  status.setAttribute('role', 'status')
  const state = createStateStore(INITIAL_STATE)
  let handle = null
  let mounted = false
  function formRef(next) {
    handle = next
  }
  function mount(createServices) {
    if (mounted || !field.isConnected) {
      return
    }
    mounted = true
    const services = createServices()
    showHostedJoinForm(host, { ...services, state, formRef })
  }
  function dispose() {
    if (!mounted) {
      return
    }
    mounted = false
    handle = null
    function unmount() {
      disposeMaterialRoot(host)
    }
    queueMicrotask(unmount)
  }
  function publish(next) {
    const current = state.read()
    const changed =
      current.kind !== next.kind || current.pending !== next.pending
    if (changed) {
      state.publish(next)
    }
  }
  function readCode() {
    return handle?.readCode() ?? ''
  }
  function clearCode() {
    handle?.clearCode()
  }
  function blurCode() {
    handle?.blurCode()
  }
  return {
    field,
    alerts,
    status,
    mount,
    dispose,
    publish,
    readCode,
    clearCode,
    blurCode,
  }
}
