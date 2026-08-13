import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { CategoriesManager } from './CategoriesManager'

export const metadata: Metadata = { title: 'Categories' }

export default async function AdminCategoriesPage() {
  const supabase = await createClient()

  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .order('name')

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Lesson Categories</h1>
        <p className="mt-1 text-muted-foreground">
          Create and organize categories to help learners filter lessons by topic.
        </p>
      </div>

      <CategoriesManager initialCategories={categories ?? []} />
    </div>
  )
}
