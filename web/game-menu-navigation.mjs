const HOME_MODE = 'menu'
const PAGES_KEEPING_STATUS = ['new-game', 'storage-help']
function focusToggle(toggle) {
  if (!toggle.closest('[aria-hidden=true]')) {
    toggle.focus({ preventScroll: true })
  }
}
export function createMenuNavigation({ menu, hosted, toggle, measureStorage }) {
  function enter(page, returnedFrom = null) {
    menu.update({ open: true, page, returnedFrom })
    if (page === 'storage' && !menu.read().temporaryStorage) {
      void measureStorage()
    }
  }
  function close() {
    hosted.dispose()
    menu.update({ open: false })
  }
  function openHome() {
    if (!menu.read().open) {
      focusToggle(toggle)
    }
    menu.update({ status: null })
    enter('home')
  }
  function openHostedMatch(matchCode = null) {
    const { game, open } = menu.read()
    if (!window.goonkHostedAlerts || game.mode !== HOME_MODE) {
      return
    }
    if (!open && document.activeElement === document.body) {
      focusToggle(toggle)
    }
    hosted.request(matchCode)
    menu.update({ status: null })
    enter('hosted-match')
  }
  function show(page) {
    if (page === 'hosted-match') {
      openHostedMatch()
      return
    }
    if (!PAGES_KEEPING_STATUS.includes(page)) {
      menu.update({ status: null })
    }
    enter(page)
  }
  function back() {
    const { page } = menu.read()
    if (page === 'hosted-match') {
      if (hosted.back()) {
        return
      }
      if (window.goonkMobileActive) {
        close()
        return
      }
    }
    enter(page === 'storage-help' ? 'storage' : 'home', page)
  }
  return { openHome, openHostedMatch, show, back, close }
}
