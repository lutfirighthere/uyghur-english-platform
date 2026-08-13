import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { LessonForm } from '@/components/admin/LessonForm'

interface EditLessonPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: EditLessonPageProps): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('lessons').select('title').eq('id', id).single()
  return { title: data ? `Edit: ${data.title}` : 'Edit Lesson' }
}

export default async function EditLessonPage({ params }: EditLessonPageProps) {
  const { id } = await params
  const supabase = await createClient()

  const [{ data: lesson }, { data: categories }] = await Promise.all([
    supabase
      .from('lessons')
      .select('*, categories(*), transcript_segments(*), vocabulary(*)')
      .eq('id', id)
      .order('sort_order', { referencedTable: 'transcript_segments', ascending: true })
      .order('sort_order', { referencedTable: 'vocabulary', ascending: true })
      .single(),
    supabase.from('categories').select('*').order('name'),
  ])

  if (!lesson) notFound()

  return <LessonForm lesson={lesson} categories={categories ?? []} />
}
