'use client'

import { useState, useRef, useEffect, useCallback } from 'react'

interface VideoPlayerProps {
  videoId: string
  onTimeUpdate?: (seconds: number) => void
  seekTo?: number | null
}

declare global {
  interface Window {
    YT: {
      Player: new (
        id: string | HTMLElement,
        options: {
          videoId?: string
          playerVars?: Record<string, number | string>
          events?: {
            onReady?: () => void
            onStateChange?: (event: { data: number }) => void
          }
        }
      ) => YTPlayer
      PlayerState: { PLAYING: number; PAUSED: number; ENDED: number }
    }
    onYouTubeIframeAPIReady: () => void
  }
}

interface YTPlayer {
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  getCurrentTime: () => number
  destroy: () => void
}

export function VideoPlayer({ videoId, onTimeUpdate, seekTo }: VideoPlayerProps) {
  const playerRef = useRef<YTPlayer | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const [ready, setReady] = useState(false)
  const playerId = `yt-player-${videoId}`

  const initPlayer = useCallback(() => {
    const el = document.getElementById(playerId)
    if (!el) return

    playerRef.current = new window.YT.Player(playerId, {
      videoId,
      playerVars: {
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
      },
      events: {
        onReady: () => {
          setReady(true)
          if (onTimeUpdate) {
            intervalRef.current = setInterval(() => {
              if (playerRef.current) {
                onTimeUpdate(playerRef.current.getCurrentTime())
              }
            }, 500)
          }
        },
      },
    })
  }, [videoId, onTimeUpdate, playerId])

  useEffect(() => {
    if (typeof window === 'undefined') return

    if (window.YT?.Player) {
      initPlayer()
    } else {
      const prev = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        prev?.()
        initPlayer()
      }
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const tag = document.createElement('script')
        tag.src = 'https://www.youtube.com/iframe_api'
        document.head.appendChild(tag)
      }
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      playerRef.current?.destroy()
    }
  }, [initPlayer])

  useEffect(() => {
    if (seekTo !== null && seekTo !== undefined && playerRef.current && ready) {
      playerRef.current.seekTo(seekTo, true)
    }
  }, [seekTo, ready])

  return (
    <div
      className="relative w-full overflow-hidden rounded-xl bg-black shadow-lg"
      style={{ paddingTop: '56.25%' }}
      aria-label="YouTube video player"
    >
      <div id={playerId} className="absolute inset-0 h-full w-full" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted rounded-xl">
          <div className="text-muted-foreground text-sm">Loading video…</div>
        </div>
      )}
    </div>
  )
}
