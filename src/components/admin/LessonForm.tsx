'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TranscriptEditor } from '@/components/admin/TranscriptEditor'
import { VocabularyEditor } from '@/components/admin/VocabularyEditor'
import type { SegmentDraft } from '@/components/admin/TranscriptEditor'
import type { VocabDraft } from '@/components/admin/VocabularyEditor'
import { createClient } from '@/lib/supabase/client'
import { extractYouTubeVideoId, generateSlug } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import type { Lesson, Category, TranscriptSegment, VocabularyItem } from '@/types'

interface LessonFormProps {
  lesson?: Lesson & {
    categories?: Category | null
    transcript_segments?: TranscriptSegment[]
    vocabulary?: VocabularyItem[]
  }
  categories: Category[]
}

function generateDraftId() {
  return `draft-${Math.random().toString(36).slice(2)}`
}

export function LessonForm({ lesson, categories }: LessonFormProps) {
  const router = useRouter()
  const supabase = createClient()
  const isEditing = !!lesson

  // Form state
  const [title, setTitle] = useState(lesson?.title ?? '')
  const [slug, setSlug] = useState(lesson?.slug ?? '')
  const [description, setDescription] = useState(lesson?.description ?? '')
  const [youtubeUrl, setYoutubeUrl] = useState(lesson?.youtube_url ?? '')
  const [level, setLevel] = useState<string>(lesson?.level ?? 'beginner')
  const [categoryId, setCategoryId] = useState<string>(lesson?.category_id ?? '')
  const [thumbnailUrl, setThumbnailUrl] = useState(lesson?.thumbnail_url ?? '')
  const [sortOrder, setSortOrder] = useState<string>(
    lesson?.sort_order != null ? String(lesson.sort_order) : ''
  )

  const [segments, setSegments] = useState<SegmentDraft[]>(
    (lesson?.transcript_segments ?? []).map(s => ({
      ...s,
      id: generateDraftId(),
    }))
  )
  const [vocabItems, setVocabItems] = useState<VocabDraft[]>(
    (lesson?.vocabulary ?? []).map(v => ({
      ...v,
      id: generateDraftId(),
    }))
  )

  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Auto-generate slug from title (only if not editing and slug is empty/auto)
  useEffect(() => {
    if (!isEditing && title && !slug) {
      setSlug(generateSlug(title))
    }
  }, [title, isEditing, slug])

  // Extract YouTube thumbnail when URL changes
  useEffect(() => {
    const videoId = extractYouTubeVideoId(youtubeUrl)
    if (videoId && !thumbnailUrl) {
      setThumbnailUrl(`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`)
    }
  }, [youtubeUrl, thumbnailUrl])

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!title.trim()) errs.title = 'Title is required.'
    if (!slug.trim()) errs.slug = 'Slug is required.'
    if (!youtubeUrl.trim()) errs.youtubeUrl = 'YouTube URL is required.'
    if (youtubeUrl && !extractYouTubeVideoId(youtubeUrl)) {
      errs.youtubeUrl = 'This does not look like a valid YouTube URL.'
    }
    if (!level) errs.level = 'Level is required.'
    return errs
  }

  const buildPayload = (status: 'draft' | 'published') => {
    const videoId = extractYouTubeVideoId(youtubeUrl)
    return {
      title: title.trim(),
      slug: slug.trim(),
      description: description.trim() || null,
      youtube_url: youtubeUrl.trim(),
      youtube_video_id: videoId,
      thumbnail_url: thumbnailUrl.trim() || (videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null),
      level,
      category_id: categoryId || null,
      sort_order: sortOrder ? parseInt(sortOrder, 10) : null,
      status,
      published_at: status === 'published' ? new Date().toISOString() : lesson?.published_at ?? null,
      updated_at: new Date().toISOString(),
    }
  }

  const saveLesson = async (status: 'draft' | 'published') => {
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setErrors({})

    const isSavingDraft = status === 'draft'
    if (isSavingDraft) setSaving(true)
    else setPublishing(true)

    try {
      let lessonId: string

      if (isEditing) {
        const { error } = await supabase
          .from('lessons')
          .update(buildPayload(status))
          .eq('id', lesson.id)
        if (error) throw error
        lessonId = lesson.id
      } else {
        const { data, error } = await supabase
          .from('lessons')
          .insert(buildPayload(status))
          .select('id')
          .single()
        if (error) throw error
        lessonId = data.id
      }

      // Save transcript segments
      await supabase.from('transcript_segments').delete().eq('lesson_id', lessonId)
      if (segments.length > 0) {
        const { error } = await supabase.from('transcript_segments').insert(
          segments.map(({ id, ...s }) => ({ ...s, lesson_id: lessonId }))
        )
        if (error) throw error
      }

      // Save vocabulary
      await supabase.from('vocabulary').delete().eq('lesson_id', lessonId)
      if (vocabItems.length > 0) {
        const { error } = await supabase.from('vocabulary').insert(
          vocabItems.map(({ id, ...v }) => ({ ...v, lesson_id: lessonId }))
        )
        if (error) throw error
      }

      toast({
        title: status === 'published' ? 'Lesson published!' : 'Draft saved.',
        description:
          status === 'published'
            ? 'The lesson is now visible on the public website.'
            : 'Your lesson has been saved as a draft.',
        variant: 'success',
      })

      if (!isEditing) {
        router.push(`/admin/lessons`)
        router.refresh()
      } else {
        router.refresh()
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred.'
      toast({
        title: 'Error saving lesson',
        description: message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
      setPublishing(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" aria-label="Go back to lessons">
          <Link href="/admin/lessons">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold">
            {isEditing ? 'Edit Lesson' : 'New Lesson'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isEditing ? `Editing: ${lesson.title}` : 'Create a new lesson'}
          </p>
        </div>
      </div>

      {/* Basic Information */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-5">
        <h2 className="text-base font-semibold">Basic Information</h2>

        <div className="space-y-1.5">
          <Label htmlFor="lesson-title">
            Title <span className="text-destructive" aria-label="required">*</span>
          </Label>
          <Input
            id="lesson-title"
            value={title}
            onChange={e => {
              setTitle(e.target.value)
              if (!isEditing) setSlug(generateSlug(e.target.value))
            }}
            placeholder="e.g. Greetings and Introductions"
            aria-required="true"
            aria-describedby={errors.title ? 'title-error' : undefined}
          />
          {errors.title && (
            <p id="title-error" role="alert" className="text-xs text-destructive">
              {errors.title}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lesson-slug">
            Slug <span className="text-destructive" aria-label="required">*</span>
          </Label>
          <Input
            id="lesson-slug"
            value={slug}
            onChange={e => setSlug(e.target.value)}
            placeholder="greetings-and-introductions"
            aria-required="true"
            aria-describedby={errors.slug ? 'slug-error' : undefined}
          />
          {errors.slug && (
            <p id="slug-error" role="alert" className="text-xs text-destructive">
              {errors.slug}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Used in the URL: /lessons/<strong>{slug || 'your-slug'}</strong>
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lesson-description">Description</Label>
          <Textarea
            id="lesson-description"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Brief description of what learners will practice in this lesson…"
            className="min-h-[80px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="lesson-level">
              Level <span className="text-destructive" aria-label="required">*</span>
            </Label>
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger id="lesson-level" aria-required="true">
                <SelectValue placeholder="Select level…" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lesson-category">Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="lesson-category">
                <SelectValue placeholder="No category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">No category</SelectItem>
                {categories.map(cat => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lesson-youtube-url">
            YouTube URL <span className="text-destructive" aria-label="required">*</span>
          </Label>
          <Input
            id="lesson-youtube-url"
            type="url"
            value={youtubeUrl}
            onChange={e => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            aria-required="true"
            aria-describedby={errors.youtubeUrl ? 'youtube-error' : undefined}
          />
          {errors.youtubeUrl && (
            <p id="youtube-error" role="alert" className="text-xs text-destructive">
              {errors.youtubeUrl}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lesson-thumbnail">Thumbnail URL (auto-filled from YouTube)</Label>
          <Input
            id="lesson-thumbnail"
            type="url"
            value={thumbnailUrl}
            onChange={e => setThumbnailUrl(e.target.value)}
            placeholder="https://img.youtube.com/vi/..."
          />
          {thumbnailUrl && (
            <img
              src={thumbnailUrl}
              alt="Lesson thumbnail preview"
              className="mt-2 rounded-lg h-24 w-auto object-cover border border-border"
            />
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lesson-sort-order">Sort Order (optional)</Label>
          <Input
            id="lesson-sort-order"
            type="number"
            value={sortOrder}
            onChange={e => setSortOrder(e.target.value)}
            placeholder="e.g. 1"
            className="w-32"
          />
          <p className="text-xs text-muted-foreground">
            Lower numbers appear first in sorted lists.
          </p>
        </div>
      </section>

      {/* Transcript */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold">Transcript</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Upload an .srt or .vtt file to auto-parse segments, or add them manually. Then
            add Uyghur translations to each segment.
          </p>
        </div>
        <TranscriptEditor segments={segments} onChange={setSegments} />
      </section>

      {/* Vocabulary */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold">Vocabulary</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Add key words and phrases from this lesson with their Uyghur translations.
          </p>
        </div>
        <VocabularyEditor items={vocabItems} onChange={setVocabItems} />
      </section>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-8">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {isEditing && lesson.slug && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/lessons/${lesson.slug}`} target="_blank">
                <Eye className="h-4 w-4 mr-1.5" />
                Preview
              </Link>
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button
            variant="outline"
            onClick={() => saveLesson('draft')}
            disabled={saving || publishing}
            className="flex-1 sm:flex-none"
          >
            {saving ? 'Saving…' : 'Save Draft'}
          </Button>
          <Button
            onClick={() => saveLesson('published')}
            disabled={saving || publishing}
            className="flex-1 sm:flex-none"
          >
            {publishing ? 'Publishing…' : 'Publish'}
          </Button>
        </div>
      </div>
    </div>
  )
}
