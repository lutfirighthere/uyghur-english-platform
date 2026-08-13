import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import type { Lesson } from '@/types'
import type { BadgeProps } from '@/components/ui/badge'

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

interface LessonCardProps {
  lesson: Lesson & {
    categories?: { name: string } | null
    vocab_count?: number
  }
}

export function LessonCard({ lesson }: LessonCardProps) {
  const thumbnailSrc =
    lesson.thumbnail_url ??
    (lesson.youtube_video_id
      ? `https://img.youtube.com/vi/${lesson.youtube_video_id}/hqdefault.jpg`
      : null)

  return (
    <Link href={`/lessons/${lesson.slug}`} className="group block h-full">
      <Card className="h-full overflow-hidden transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 border-border/60">
        {/* Thumbnail */}
        <div className="relative aspect-video w-full overflow-hidden bg-muted">
          {thumbnailSrc ? (
            <img
              src={thumbnailSrc}
              alt={`Thumbnail for ${lesson.title}`}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <BookOpen className="h-10 w-10 text-muted-foreground/40" />
            </div>
          )}
          <div className="absolute top-2 left-2">
            <LevelBadge level={lesson.level} />
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-2">
          <h3 className="font-semibold text-base leading-snug line-clamp-2 text-foreground group-hover:text-primary transition-colors">
            {lesson.title}
          </h3>

          {lesson.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">{lesson.description}</p>
          )}

          <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground flex-wrap">
            {lesson.categories?.name && (
              <span className="rounded-full bg-muted px-2 py-0.5 font-medium">
                {lesson.categories.name}
              </span>
            )}
            {lesson.vocab_count != null && lesson.vocab_count > 0 && (
              <span>{lesson.vocab_count} vocab words</span>
            )}
          </div>
        </div>
      </Card>
    </Link>
  )
}
