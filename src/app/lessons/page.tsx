import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Header } from '@/components/public/Header'
import { Footer } from '@/components/public/Footer'
import { LessonCard } from '@/components/public/LessonCard'
import { EmptyState } from '@/components/public/EmptyState'
import { SearchAndFilter } from '@/components/public/SearchAndFilter'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Lessons',
  description:
    'Browse all English lessons with bilingual Uyghur transcripts. Filter by level and category.',
}

interface LessonsPageProps {
  searchParams: Promise<{
    q?: string
    level?: string
    category?: string
    page?: string
  }>
}

const PAGE_SIZE = 12

export default async function LessonsPage({ searchParams }: LessonsPageProps) {
  const params = await searchParams
  const query = params.q ?? ''
  const level = params.level ?? ''
  const categorySlug = params.category ?? ''
  const page = parseInt(params.page ?? '1', 10)
  const offset = (page - 1) * PAGE_SIZE

  const supabase = await createClient()

  // Fetch categories for filter
  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .order('name')

  // Build lesson query
  let lessonsQuery = supabase
    .from('lessons')
    .select('*, categories!inner(name, slug)', { count: 'exact' })
    .eq('status', 'published')
    .order('published_at', { ascending: false })

  if (query) {
    lessonsQuery = lessonsQuery.or(
      `title.ilike.%${query}%,description.ilike.%${query}%`
    )
  }
  if (level) {
    lessonsQuery = lessonsQuery.eq('level', level)
  }
  if (categorySlug) {
    // Filter by category slug via join
    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', categorySlug)
      .single()
    if (cat) {
      lessonsQuery = lessonsQuery.eq('category_id', cat.id)
    }
  }

  const { data: lessons, count } = await lessonsQuery
    .range(offset, offset + PAGE_SIZE - 1)

  const totalPages = Math.ceil((count ?? 0) / PAGE_SIZE)
  const allLessons = lessons ?? []

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Lessons</h1>
            <p className="mt-2 text-muted-foreground">
              Browse all published lessons. Filter by level or category to find what you need.
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar: Filters */}
            <aside className="w-full lg:w-56 shrink-0">
              <div className="rounded-xl border border-border bg-card p-4">
                <Suspense fallback={null}>
                  <SearchAndFilter categories={categories ?? []} />
                </Suspense>
              </div>
            </aside>

            {/* Main: Lessons grid */}
            <div className="flex-1 min-w-0">
              {/* Active filter summary */}
              {(query || level || categorySlug) && (
                <div className="mb-4 text-sm text-muted-foreground">
                  Showing{' '}
                  <span className="font-medium text-foreground">{count ?? 0}</span>{' '}
                  result{(count ?? 0) !== 1 ? 's' : ''}
                  {query && (
                    <> for <span className="font-medium text-foreground">"{query}"</span></>
                  )}
                </div>
              )}

              {allLessons.length === 0 ? (
                <EmptyState
                  title="No lessons match your filters"
                  description={
                    query || level || categorySlug
                      ? 'Try adjusting your search or removing some filters.'
                      : 'No lessons have been published yet. Check back soon!'
                  }
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {allLessons.map(lesson => (
                      <LessonCard key={lesson.id} lesson={lesson} />
                    ))}
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="mt-10 flex items-center justify-center gap-2">
                      {page > 1 && (
                        <a
                          href={`/lessons?${new URLSearchParams({
                            ...(query && { q: query }),
                            ...(level && { level }),
                            ...(categorySlug && { category: categorySlug }),
                            page: String(page - 1),
                          })}`}
                          className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent transition-colors"
                          aria-label="Previous page"
                        >
                          Previous
                        </a>
                      )}
                      <span className="text-sm text-muted-foreground">
                        Page {page} of {totalPages}
                      </span>
                      {page < totalPages && (
                        <a
                          href={`/lessons?${new URLSearchParams({
                            ...(query && { q: query }),
                            ...(level && { level }),
                            ...(categorySlug && { category: categorySlug }),
                            page: String(page + 1),
                          })}`}
                          className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent transition-colors"
                          aria-label="Next page"
                        >
                          Next
                        </a>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
