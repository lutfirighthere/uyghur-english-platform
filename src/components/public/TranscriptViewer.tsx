'use client'

import { useState } from 'react'
import { formatSeconds } from '@/lib/utils'
import type { TranscriptSegment, TranscriptView } from '@/types'
import { cn } from '@/lib/utils'

interface TranscriptViewerProps {
  segments: TranscriptSegment[]
  currentTime?: number
  onSeek?: (seconds: number) => void
}

const VIEWS: { value: TranscriptView; label: string }[] = [
  { value: 'english', label: 'English' },
  { value: 'both', label: 'English + Uyghur' },
  { value: 'uyghur', label: 'Uyghur' },
]

export function TranscriptViewer({ segments, currentTime, onSeek }: TranscriptViewerProps) {
  const [view, setView] = useState<TranscriptView>('both')

  if (!segments || segments.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-muted/30 p-8 text-center">
        <p className="text-sm text-muted-foreground">
          No transcript available for this lesson.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* View Selector */}
      <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/30 p-1 w-fit">
        {VIEWS.map(v => (
          <button
            key={v.value}
            onClick={() => setView(v.value)}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium transition-all',
              view === v.value
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
            aria-pressed={view === v.value}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Segments */}
      <div className="rounded-xl border border-border divide-y divide-border/50 overflow-hidden max-h-[520px] overflow-y-auto">
        {segments.map(segment => {
          const isActive =
            currentTime !== undefined &&
            currentTime >= segment.start_time &&
            (segment.end_time === null || currentTime < (segment.end_time ?? Infinity))

          return (
            <div
              key={segment.id}
              className={cn(
                'flex gap-4 px-4 py-3 transition-colors',
                isActive
                  ? 'bg-primary/5 border-l-2 border-l-primary'
                  : 'hover:bg-muted/40'
              )}
            >
              {/* Timestamp */}
              <button
                onClick={() => onSeek?.(segment.start_time)}
                disabled={!onSeek}
                className={cn(
                  'shrink-0 font-mono text-xs pt-0.5 tabular-nums min-w-[36px] transition-colors',
                  onSeek
                    ? 'text-primary hover:text-primary/80 cursor-pointer'
                    : 'text-muted-foreground cursor-default',
                  isActive && 'font-semibold'
                )}
                title={onSeek ? `Seek to ${formatSeconds(segment.start_time)}` : undefined}
                aria-label={`Go to ${formatSeconds(segment.start_time)}`}
              >
                {formatSeconds(segment.start_time)}
              </button>

              {/* Text */}
              <div className="flex-1 space-y-1 min-w-0">
                {(view === 'english' || view === 'both') && segment.english_text && (
                  <p
                    className={cn(
                      'text-sm leading-relaxed text-foreground',
                      isActive && 'font-medium'
                    )}
                  >
                    {segment.english_text}
                  </p>
                )}
                {(view === 'uyghur' || view === 'both') && segment.uyghur_text && (
                  <p
                    dir="rtl"
                    lang="ug"
                    className="text-sm leading-loose text-muted-foreground"
                  >
                    {segment.uyghur_text}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
