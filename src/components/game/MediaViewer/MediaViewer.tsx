import { useState, useRef } from 'react'
import {
  Box,
  Stack,
  Typography,
  Alert,
  Slider,
} from '../../../components/material/components.mjs'
import { useGameMessage, Action, Heading } from '../shared.js'
import type { ReactElement } from 'react'
import type {
  MediaClipProps,
  MediaControlsProps,
  MediaViewerProps,
  MediaSourceProps,
} from './MediaViewer.types'

function MediaClip({
  isVideo,
  video,
  src: mediaSource,
  muted,
  title,
  setDuration,
  setTime,
  setPlaying,
  playbackError,
}: MediaClipProps): ReactElement {
  return isVideo ? (
    <Box
      component="video"
      ref={video}
      src={mediaSource}
      playsInline
      muted={muted}
      preload="metadata"
      controls={false}
      aria-label={title}
      className="gx-media"
      onLoadedMetadata={({ currentTarget }) =>
        setDuration(
          Number.isFinite(currentTarget.duration) ? currentTarget.duration : 0,
        )
      }
      onTimeUpdate={({ currentTarget }) => setTime(currentTarget.currentTime)}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onEnded={() => setPlaying(false)}
      onError={playbackError}
    />
  ) : (
    <Box
      component="img"
      src={mediaSource}
      alt={title}
      className="gx-media"
      onError={playbackError}
    />
  )
}

function MediaControls({
  duration,
  time,
  error,
  seek,
  toggle,
  playing,
  muted,
  onToggleMute,
}: MediaControlsProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Stack sx={{ gap: 1 }}>
      <Slider
        aria-label={translate('gameComponents.videoPosition')}
        min={0}
        max={duration || 1}
        value={Math.min(time, duration || 1)}
        disabled={!duration || error}
        onChange={seek}
      />
      <Stack direction="row" sx={{ gap: 1 }}>
        <Action onClick={toggle} disabled={error}>
          {playing
            ? translate('gameComponents.pause')
            : translate('gameComponents.play')}
        </Action>
        <Action onClick={onToggleMute}>
          {muted
            ? translate('gameComponents.enableSound')
            : translate('gameComponents.mute')}
        </Action>
      </Stack>
    </Stack>
  )
}

function MediaSource({
  src: mediaSource,
  kind,
  title,
  caption,
  onClose,
  muted,
  onToggleMute,
}: MediaSourceProps): ReactElement {
  const translate = useGameMessage()
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [duration, setDuration] = useState(0)
  const [time, setTime] = useState(0)
  const [error, setError] = useState(false)

  async function toggle(): Promise<void> {
    const media = video.current
    try {
      if (media?.paused) {
        await media.play()
      } else {
        media?.pause()
      }
    } catch {
      setError(true)
    }
  }

  const playbackVideo = video.current
  const seek = playbackVideo
    ? (_event: Event, position: number): void => {
        playbackVideo.currentTime = position
        setTime(position)
      }
    : undefined

  function playbackError(): void {
    return setError(true)
  }

  const isVideo = kind === 'video'

  return (
    <Stack data-game-component="media" sx={{ gap: 1.5 }}>
      <Heading>{title}</Heading>
      {error ? (
        <Alert severity="error">
          {translate('gameComponents.unableToPlayThisMedia')}
        </Alert>
      ) : (
        <MediaClip
          isVideo={isVideo}
          video={video}
          src={mediaSource}
          muted={muted}
          title={title}
          setDuration={setDuration}
          setTime={setTime}
          setPlaying={setPlaying}
          playbackError={playbackError}
        />
      )}
      <Typography variant="body2">{caption}</Typography>
      {isVideo && (
        <MediaControls
          duration={duration}
          time={time}
          error={error}
          seek={seek}
          toggle={() => {
            void toggle()
          }}
          playing={playing}
          muted={muted}
          onToggleMute={onToggleMute}
        />
      )}
      {onClose && (
        <Action onClick={onClose}>{translate('exchange.cancelFinish')}</Action>
      )}
    </Stack>
  )
}

export function MediaViewer({
  src: mediaSource,
  kind = 'image',
  title,
  caption,
  onClose,
}: MediaViewerProps): ReactElement {
  const [muted, setMuted] = useState(false)

  return (
    <MediaSource
      key={mediaSource}
      src={mediaSource}
      kind={kind}
      title={title}
      caption={caption}
      onClose={onClose}
      muted={muted}
      onToggleMute={() => setMuted((previous) => !previous)}
    />
  )
}
