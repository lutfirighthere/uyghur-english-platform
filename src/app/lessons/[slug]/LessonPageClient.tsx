'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, ChevronUp } from 'lucide-react'
import { VideoPlayer } from '@/components/public/VideoPlayer'
import { TranscriptViewer } from '@/components/public/TranscriptViewer'
import { VocabularyList } from '@/components/public/VocabularyList'
import { Badge, type BadgeProps } from '@/components/ui/badge'
import type { LessonWithRelations } from '@/types'

interface LessonPageClientProps {
  lesson: LessonWithRelations
  prevLesson: { slug: string; title: string } | null
  nextLesson: { slug: string; title: string } | null
}

function LevelBadge({ level }: { level: string }) {
  const map: Record<string, BadgeProps['variant']> = {
    beginner: 'beginner',
    intermediate: 'intermediate',
    advanced: 'advanced',
  }
  const label: Record<string, string> = {
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
  }
  return <Badge variant={map[level] ?? 'default'}>{label[level] ?? level}</Badge>
}

export function LessonPageClient({
  lesson,
  prevLesson,
  nextLesson,
}: LessonPageClientProps) {
  const [currentTime, setCurrentTime] = useState<number>(0)
  const [seekTo, setSeekTo] = useState<number | null>(null)
  const [vocabOpen, setVocabOpen] = useState(true)

  const handleSeek = (seconds: number) => {
    setSeekTo(seconds)
    // Reset after a tick so the same timestamp can be re-sought
    setTimeout(() => setSeekTo(null), 100)
  }

  return (
    <div className="space-y-8">
      {/* Lesson Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={lesson.level} />
          {lesson.categories && (
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              {lesson.categories.name}
            </span>
          )}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
          {lesson.title}
        </h1>
        {lesson.description && (
          <p className="text-muted-foreground leading-relaxed">{lesson.description}</p>
        )}
      </div>

      {/* Video */}
      {lesson.youtube_video_id && (
        <div>
          <VideoPlayer
            videoId={lesson.youtube_video_id}
            onTimeUpdate={setCurrentTime}
            seekTo={seekTo}
          />
        </div>
      )}

      {/* Transcript */}
      {lesson.transcript_segments && lesson.transcript_segments.length > 0 && (
        <section aria-labelledby="transcript-heading">
          <h2 id="transcript-heading" className="mb-4 text-xl font-semibold">
            Transcript
          </h2>
          <TranscriptViewer
            segments={lesson.transcript_segments}
            currentTime={currentTime}
            onSeek={handleSeek}
          />
        </section>
      )}

      {/* Vocabulary */}
      {lesson.vocabulary && lesson.vocabulary.length > 0 && (
        <section aria-labelledby="vocab-heading">
          <button
            onClick={() => setVocabOpen(!vocabOpen)}
            className="flex w-full items-center justify-between mb-4 group"
            aria-expanded={vocabOpen}
            aria-controls="vocab-list"
          >
            <h2
              id="vocab-heading"
              className="text-xl font-semibold group-hover:text-primary transition-colors"
            >
              Vocabulary ({lesson.vocabulary.length})
            </h2>
            {vocabOpen ? (
              <ChevronUp className="h-5 w-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            )}
          </button>
          {vocabOpen && (
            <div id="vocab-list">
              <VocabularyList items={lesson.vocabulary} />
            </div>
          )}
        </section>
      )}

      {/* Navigation */}
      <nav
        className="border-t border-border/60 pt-8 grid grid-cols-2 gap-4"
        aria-label="Lesson navigation"
      >
        <div>
          {prevLesson ? (
            <Link
              href={`/lessons/${prevLesson.slug}`}
              className="group flex flex-col gap-1 rounded-xl border border-border p-4 hover:bg-accent transition-colors"
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <ArrowLeft className="h-3 w-3" />
                Previous
              </span>
              <span className="text-sm font-semibold line-clamp-2 group-hover:text-primary transition-colors">
                {prevLesson.title}
              </span>
            </Link>
          ) : (
            <div />
          )}
        </div>

        <div className="text-right">
          {nextLesson ? (
            <Link
              href={`/lessons/${nextLesson.slug}`}
              className="group flex flex-col gap-1 rounded-xl border border-border p-4 hover:bg-accent transition-colors text-right"
            >
              <span className="flex items-center justify-end gap-1.5 text-xs font-medium text-muted-foreground">
                Next
                <ArrowRight className="h-3 w-3" />
              </span>
              <span className="text-sm font-semibold line-clamp-2 group-hover:text-primary transition-colors">
                {nextLesson.title}
              </span>
            </Link>
          ) : (
            <div />
          )}
        </div>
      </nav>
    </div>
  )
}
