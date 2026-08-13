import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { Header } from '@/components/public/Header'
import { Footer } from '@/components/public/Footer'
import { LessonPageClient } from './LessonPageClient'
import { createClient } from '@/lib/supabase/server'
import type { LessonWithRelations } from '@/types'

interface LessonPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: LessonPageProps): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const { data: lesson } = await supabase
    .from('lessons')
    .select('title, description')
    .eq('slug', slug)
    .eq('status', 'published')
    .single()

  if (!lesson) return { title: 'Lesson Not Found' }
  return {
    title: lesson.title,
    description: lesson.description ?? undefined,
  }
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { slug } = await params
  const supabase = await createClient()

  // Fetch lesson with relations
  const { data: lesson } = await supabase
    .from('lessons')
    .select('*, categories(*), transcript_segments(*), vocabulary(*)')
    .eq('slug', slug)
    .eq('status', 'published')
    .order('sort_order', { referencedTable: 'transcript_segments', ascending: true })
    .order('sort_order', { referencedTable: 'vocabulary', ascending: true })
    .single()

  if (!lesson) notFound()

  // Fetch prev/next lessons for navigation
  const { data: allLessons } = await supabase
    .from('lessons')
    .select('id, slug, title, published_at')
    .eq('status', 'published')
    .order('published_at', { ascending: true })

  const idx = allLessons?.findIndex(l => l.id === lesson.id) ?? -1
  const prevLesson = idx > 0 ? allLessons![idx - 1] : null
  const nextLesson =
    allLessons && idx >= 0 && idx < allLessons.length - 1 ? allLessons[idx + 1] : null

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
          <LessonPageClient
            lesson={lesson as LessonWithRelations}
            prevLesson={prevLesson ?? null}
            nextLesson={nextLesson ?? null}
          />
        </div>
      </main>

      <Footer />
    </div>
  )
}
