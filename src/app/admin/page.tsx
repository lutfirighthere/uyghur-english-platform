import type { Metadata } from 'next'
import Link from 'next/link'
import { PlusCircle, BookOpen, Globe, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  const [
    { count: totalLessons },
    { count: publishedLessons },
    { count: draftLessons },
    { count: totalCategories },
  ] = await Promise.all([
    supabase.from('lessons').select('*', { count: 'exact', head: true }),
    supabase.from('lessons').select('*', { count: 'exact', head: true }).eq('status', 'published'),
    supabase.from('lessons').select('*', { count: 'exact', head: true }).eq('status', 'draft'),
    supabase.from('categories').select('*', { count: 'exact', head: true }),
  ])

  const stats = [
    {
      label: 'Total Lessons',
      value: totalLessons ?? 0,
      icon: BookOpen,
      color: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Published',
      value: publishedLessons ?? 0,
      icon: Globe,
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Drafts',
      value: draftLessons ?? 0,
      icon: FileText,
      color: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'Categories',
      value: totalCategories ?? 0,
      icon: BookOpen,
      color: 'text-indigo-600 bg-indigo-50',
    },
  ]

  const isEmpty = (totalLessons ?? 0) === 0

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            Manage your lesson content from here.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/lessons/new" id="dashboard-add-lesson">
            <PlusCircle className="h-4 w-4 mr-2" />
            Add Lesson
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(stat => (
          <Card key={stat.label} className="border-border/60">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="mt-1 text-3xl font-bold">{stat.value}</p>
                </div>
                <div className={`rounded-xl p-2.5 ${stat.color}`}>
                  <stat.icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty state */}
      {isEmpty ? (
        <Card className="border-dashed border-border">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <BookOpen className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="mb-2 text-lg font-semibold">Add your first lesson to get started</h2>
            <p className="mb-6 max-w-sm text-sm text-muted-foreground">
              Create a lesson, upload a transcript, add vocabulary, then publish it. Once
              published, it will appear on the public website automatically.
            </p>
            <Button asChild>
              <Link href="/admin/lessons/new" id="dashboard-empty-add-lesson">
                <PlusCircle className="h-4 w-4 mr-2" />
                Add Your First Lesson
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Button asChild variant="outline" className="h-auto py-3 flex-col gap-1.5">
              <Link href="/admin/lessons/new">
                <PlusCircle className="h-5 w-5" />
                <span className="text-sm">Add Lesson</span>
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-auto py-3 flex-col gap-1.5">
              <Link href="/admin/import">
                <FileText className="h-5 w-5" />
                <span className="text-sm">Import</span>
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-auto py-3 flex-col gap-1.5">
              <Link href="/admin/lessons">
                <BookOpen className="h-5 w-5" />
                <span className="text-sm">Manage Lessons</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
