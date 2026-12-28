export function createHeroSheetDisplay(
  { root, onViewChange },
  mount,
  session,
  refreshDock,
) {
  let classic = false
  function show() {
    root.dataset['heroView'] = classic ? 'classic' : 'mobile'
    const showMobileSheet = !classic && session.state.mode === 'hero'
    mount.toggle(showMobileSheet)
  }
  function switchView(showClassicSheet) {
    if (showClassicSheet) {
      session.destination = null
    }
    classic = showClassicSheet
    show()
    refreshDock()
    onViewChange()
  }
  function showClassic() {
    switchView(true)
  }
  function showMobile() {
    switchView(false)
  }
  function clear() {
    classic = false
    delete root.dataset['heroView']
  }
  return { show, showClassic, showMobile, clear }
}
