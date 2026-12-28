import type { RefObject } from 'react'
import type { MouseEventHandler, ReactNode } from 'react'

export interface MediaViewerProps {
  readonly src: string
  readonly kind?: 'image' | 'video'
  readonly title: string
  readonly caption?: ReactNode
  readonly onClose?: MouseEventHandler<HTMLButtonElement> | undefined
}

export interface MediaSourceProps extends MediaViewerProps {
  readonly muted: boolean
  readonly onToggleMute: () => void
}

export interface MediaClipProps extends Pick<
  MediaSourceProps,
  'src' | 'title' | 'muted'
> {
  readonly isVideo: boolean
  readonly video: RefObject<HTMLVideoElement | null>
  readonly setDuration: (duration: number) => void
  readonly setTime: (time: number) => void
  readonly setPlaying: (playing: boolean) => void
  readonly playbackError: () => void
}

export interface MediaControlsProps extends Pick<
  MediaSourceProps,
  'muted' | 'onToggleMute'
> {
  readonly duration: number
  readonly time: number
  readonly error: boolean
  readonly seek: ((event: Event, position: number) => void) | undefined
  readonly toggle: () => void
  readonly playing: boolean
}
