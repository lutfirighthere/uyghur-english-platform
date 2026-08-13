import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { ImportManager } from './ImportManager'

export const metadata: Metadata = { title: 'Import Lessons' }

export default async function AdminImportPage() {
  const supabase = await createClient()

  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .order('name')

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Import Lessons</h1>
        <p className="mt-1 text-muted-foreground">
          Import single lessons with transcript files or bulk import lesson metadata via CSV.
        </p>
      </div>

      <ImportManager categories={categories ?? []} />
    </div>
  )
}
