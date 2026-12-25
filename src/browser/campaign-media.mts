import { campaignMedia } from './campaign-media-data.mjs'
import { campaignMovieMedia } from './campaign-movie-data.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { decorateButton, useScreenComponents } from './ui/components.mjs'
import { createUIElement } from './ui/material-components.mjs'

export interface CampaignPicture {
  readonly mediaKey?: string
  readonly hint?: string
  readonly label?: string
}

let viewer: HTMLDialogElement | null = null

export function closeCampaignMediaViewer() {
  if (!viewer) return

  const current = viewer
  viewer = null
  current.close()
  current.remove()
}

function createHeader() {
  const controls = document.createElement('header')
  const title = document.createElement('h2')
  const close = createUIElement('button')
  title.textContent = 'Illustration'
  title.id = 'campaign-media-title'
  close.type = 'button'
  close.textContent = '✕'
  close.dataset.close = ''
  close.setAttribute('aria-label', getLanguage() === 'fr' ? 'Fermer' : 'Close')
  controls.append(title, close)

  return { controls, title, close }
}

function createEnlargedPicture(image: HTMLImageElement) {
  const scroll = document.createElement('div')
  scroll.className = 'campaign-media-scroll'
  scroll.tabIndex = 0
  scroll.append(image.cloneNode())
  required(scroll.querySelector('img'), 'enlarged picture').decoding = 'sync'

  return scroll
}

function openViewer(button: HTMLButtonElement, image: HTMLImageElement) {
  closeCampaignMediaViewer()
  const dialog = document.createElement('dialog')
  viewer = dialog
  dialog.className = 'campaign-media-viewer'
  const { controls, title, close } = createHeader()
  dialog.setAttribute('aria-labelledby', title.id)
  dialog.append(controls, createEnlargedPicture(image))
  document.body.append(dialog)
  useScreenComponents(dialog)
  dialog.addEventListener(
    'close',
    () => {
      if (viewer === dialog) viewer = null

      dialog.remove()
      if (button.isConnected) button.focus({ preventScroll: true })
    },
    { once: true },
  )
  close.addEventListener('click', () => dialog.close())
  dialog.showModal()
  close.focus({ preventScroll: true })
}

export function campaignMediaPicture(picture: CampaignPicture) {
  const key = String(picture.mediaKey)
  const media = campaignMedia[key] || campaignMovieMedia[key]
  if (!media) return null

  const button = createUIElement('button')
  button.type = 'button'
  button.className = 'campaign-media-thumbnail'
  const image = document.createElement('img')
  image.src = new URL(media.url, import.meta.url).href
  image.width = media.width
  image.height = media.height
  image.alt = picture.hint || picture.label || ''
  image.decoding = 'async'
  button.dataset.uiApp = 'heroes'
  decorateButton(button)
  button.setAttribute(
    'aria-label',
    getLanguage() === 'fr' ? 'Agrandir l’image' : 'Enlarge image',
  )
  button.append(image)
  button.addEventListener('click', () => openViewer(button, image))

  return button
}
