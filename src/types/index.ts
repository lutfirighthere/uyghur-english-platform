export type Level = 'beginner' | 'intermediate' | 'advanced'
export type LessonStatus = 'draft' | 'published'

export interface Category {
  id: string
  name: string
  slug: string
  description: string | null
  created_at: string
}

export interface Lesson {
  id: string
  title: string
  slug: string
  description: string | null
  youtube_url: string
  youtube_video_id: string | null
  thumbnail_url: string | null
  level: Level
  category_id: string | null
  status: LessonStatus
  sort_order: number | null
  created_at: string
  updated_at: string
  published_at: string | null
  created_by: string | null
  categories?: Category | null
}

export interface TranscriptSegment {
  id: string
  lesson_id: string
  start_time: number
  end_time: number | null
  english_text: string
  uyghur_text: string | null
  sort_order: number
}

export interface VocabularyItem {
  id: string
  lesson_id: string
  english_text: string
  uyghur_text: string | null
  definition: string | null
  example_sentence: string | null
  sort_order: number
}

export interface Profile {
  id: string
  email: string
  role: 'admin'
  created_at: string
}

export interface LessonWithRelations extends Lesson {
  categories: Category | null
  transcript_segments: TranscriptSegment[]
  vocabulary: VocabularyItem[]
}

export interface AdminStats {
  total: number
  published: number
  draft: number
  categories: number
}

export type TranscriptView = 'english' | 'both' | 'uyghur'
