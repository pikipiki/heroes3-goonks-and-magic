import { createStateStore } from './engine/state-store.mjs'
import { createUIElement } from './ui/material-components.mjs'
import { disposeMaterialRoot, showHostedJoinForm } from './ui/mui-runtime.mjs'
import type {
  HostedJoinFormHandle,
  HostedJoinFormServices,
  HostedJoinFormState,
  JoinField,
} from './hosted-join-form.types.mjs'

const INITIAL_STATE: HostedJoinFormState = { kind: 'invite', pending: false }

export function createJoinField(): JoinField {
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
  let handle: HostedJoinFormHandle | null = null
  let mounted = false

  function formRef(next: HostedJoinFormHandle | null): void {
    handle = next
  }

  function mount(
    createServices: () => Omit<HostedJoinFormServices, 'state' | 'formRef'>,
  ): void {
    if (mounted || !field.isConnected) {
      return
    }

    mounted = true
    const services = createServices()
    showHostedJoinForm(host, { ...services, state, formRef })
  }

  function dispose(): void {
    if (!mounted) {
      return
    }

    mounted = false
    handle = null

    function unmount(): void {
      disposeMaterialRoot(host)
    }

    queueMicrotask(unmount)
  }

  function publish(next: HostedJoinFormState): void {
    const current = state.read()
    const changed =
      current.kind !== next.kind || current.pending !== next.pending

    if (changed) {
      state.publish(next)
    }
  }

  function readCode(): string {
    return handle?.readCode() ?? ''
  }

  function clearCode(): void {
    handle?.clearCode()
  }

  function blurCode(): void {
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
