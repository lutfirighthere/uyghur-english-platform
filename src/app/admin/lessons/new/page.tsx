import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { LessonForm } from '@/components/admin/LessonForm'

export const metadata: Metadata = { title: 'New Lesson' }

export default async function NewLessonPage() {
  const supabase = await createClient()
  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .order('name')

  return <LessonForm categories={categories ?? []} />
}
