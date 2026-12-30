export const phrases = {
  fr: {
    quantity: 'Combien ?',
    pending: 'Réponse de campagne',
    score: 'Victoire !',
    name: 'Nom',
    reply: 'Réponse reçue',
    save: '✓ Enregistrer le score',
    confirm: '✓ Valider',
  },
  en: {
    quantity: 'How many?',
    pending: 'Campaign answer',
    score: 'Victory!',
    name: 'Name',
    reply: 'Answer received',
    save: '✓ Save score',
    confirm: '✓ Confirm',
  },
}

export function fixture(
  locale: string,
  state: ReturnType<typeof scenario>['state'],
  acknowledgement: string,
): string {
  return `<!doctype html><html class="goonk-mobile" lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
    <link rel="stylesheet" href="/web/mobile-upgrade.css"><link rel="stylesheet" href="/web/mobile-refinement.css">
    <section id="mobile-viewport"><main id="mobile-app" data-mode="dialog">
      <div class="mobile-play"><canvas id="mobile-scene" width="800" height="600"></canvas></div>
    </main></section>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { createDialogPresentation } from '/web/dialog-presentation.mjs'
      setLanguage(${JSON.stringify(locale)})
      const root = document.getElementById('mobile-app')
      const canvas = document.getElementById('mobile-scene')
      const renderer = createDialogPresentation({root, command() {}, pointer() {}})
      const memory = new Uint8Array(4096)
      const decoder = new TextDecoder()
      window.Module = {
        HEAPU8: memory, _malloc: () => 8, _free: () => {},
        _vcmiMobileCampaignDraft() {},
        _vcmiMobileCampaignReply(queryId, selection, start) {
          const text = decoder.decode(memory.slice(start, memory.indexOf(0, start)))
          renderer.update({mode:'map',campaignPending:true})
          fetch('/engine/reply',{method:'POST',body:JSON.stringify({queryId,selection,text})})
            .then((response) => response.json())
            .then((message) => {
              if (message.accepted) {
                renderer.update({
                  mode:'dialog',dialogKind:'message',
                  dialogPresentation:{title:${JSON.stringify(acknowledgement)},lines:[],choices:[]},
                })
              }
            })
        },
      }
      renderer.update(${JSON.stringify(state)})
      function paint() {
        renderer.paint(canvas)
        requestAnimationFrame(paint)
      }
      requestAnimationFrame(paint)
    </script>`
}

export function scenario(kind: string, names: typeof phrases.en) {
  if (kind === 'numeric-answer') {
    return {
      state: {
        mode: 'dialog',
        dialogKind: 'source-campaign',
        dialogPresentation: {
          queryId: 31,
          title: names.pending,
          lines: [],
          choices: [],
          scriptDialog: {
            kind: 'extended',
            queryId: 31,
            inputLabel: names.quantity,
            choices: [],
            canCancel: true,
          },
        },
      },
      title: names.pending,
      input: names.quantity,
      value: '29',
      queryId: 31,
    }
  }
  return {
    state: {
      mode: 'dialog',
      dialogKind: 'high-score',
      dialogPresentation: {
        queryId: 43,
        scriptDialog: {
          kind: 'extended',
          queryId: 43,
          inputLabel: 'Name',
          initialText: 'Player',
          canCancel: true,
          selection: 0,
        },
      },
      highScore: {
        queryId: 43,
        name: 'Dragon Pass',
        won: true,
        score: 235,
        days: 48,
        playerName: 'Player',
      },
    },
    title: names.score,
    input: names.name,
    value: 'Catherine Ironfist',
    queryId: 43,
  }
}
