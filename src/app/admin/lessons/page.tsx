import type { Metadata } from 'next'
import Link from 'next/link'
import { PlusCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'
import { LessonsTable } from './LessonsTable'

export const metadata: Metadata = { title: 'Manage Lessons' }

export default async function AdminLessonsPage() {
  const supabase = await createClient()

  const { data: lessons } = await supabase
    .from('lessons')
    .select('*, categories(name)')
    .order('updated_at', { ascending: false })

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Lessons</h1>
          <p className="mt-1 text-muted-foreground">
            {lessons?.length ?? 0} lesson{lessons?.length !== 1 ? 's' : ''} total
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/lessons/new">
            <PlusCircle className="h-4 w-4 mr-2" />
            Add Lesson
          </Link>
        </Button>
      </div>

      <LessonsTable lessons={lessons ?? []} />
    </div>
  )
}
