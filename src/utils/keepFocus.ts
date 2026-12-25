export function keepFocus(
  control: HTMLButtonElement | HTMLInputElement,
  fallback: HTMLElement | null,
): void {
  queueMicrotask(() => {
    if (control.disabled) {
      fallback?.focus({ preventScroll: true })
    }
  })
}
