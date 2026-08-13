'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Edit3,
  Eye,
  Globe,
  MoreHorizontal,
  Search,
  Trash2,
  UploadCloud,
  FileText,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmationDialog } from '@/components/admin/ConfirmationDialog'
import { createClient } from '@/lib/supabase/client'
import { toast } from '@/hooks/use-toast'
import type { Lesson, Category } from '@/types'

interface LessonWithCategory extends Omit<Lesson, 'categories'> {
  categories?: { name: string } | Category | null
}

interface LessonsTableProps {
  lessons: LessonWithCategory[]
}

export function LessonsTable({ lessons: initialLessons }: LessonsTableProps) {
  const router = useRouter()
  const supabase = createClient()

  const [lessons, setLessons] = useState(initialLessons)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all')

  // Confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<LessonWithCategory | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Status toggle state
  const [statusTarget, setStatusTarget] = useState<{
    lesson: LessonWithCategory
    nextStatus: 'published' | 'draft'
  } | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)

  const filteredLessons = lessons.filter(lesson => {
    const matchesSearch =
      lesson.title.toLowerCase().includes(search.toLowerCase()) ||
      (lesson.description && lesson.description.toLowerCase().includes(search.toLowerCase()))
    const matchesStatus =
      statusFilter === 'all' ? true : lesson.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      const { error } = await supabase.from('lessons').delete().eq('id', deleteTarget.id)
      if (error) throw error

      setLessons(prev => prev.filter(l => l.id !== deleteTarget.id))
      toast({
        title: 'Lesson deleted',
        description: `"${deleteTarget.title}" has been permanently deleted.`,
        variant: 'default',
      })
      setDeleteTarget(null)
      router.refresh()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete lesson.'
      toast({
        title: 'Error deleting lesson',
        description: message,
        variant: 'destructive',
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const handleStatusToggle = async () => {
    if (!statusTarget) return
    setIsUpdatingStatus(true)
    const { lesson, nextStatus } = statusTarget

    try {
      const updates = {
        status: nextStatus,
        published_at: nextStatus === 'published' ? new Date().toISOString() : lesson.published_at,
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase.from('lessons').update(updates).eq('id', lesson.id)
      if (error) throw error

      setLessons(prev =>
        prev.map(l => (l.id === lesson.id ? { ...l, ...updates } : l))
      )

      toast({
        title: nextStatus === 'published' ? 'Lesson Published' : 'Lesson Un-published',
        description:
          nextStatus === 'published'
            ? `"${lesson.title}" is now visible to learners.`
            : `"${lesson.title}" has been moved to drafts.`,
        variant: 'success',
      })
      setStatusTarget(null)
      router.refresh()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update lesson status.'
      toast({
        title: 'Error updating status',
        description: message,
        variant: 'destructive',
      })
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    } catch {
      return dateStr
    }
  }

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search lessons..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 text-sm"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1 self-start">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              statusFilter === 'all'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            All ({lessons.length})
          </button>
          <button
            onClick={() => setStatusFilter('published')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              statusFilter === 'published'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Published ({lessons.filter(l => l.status === 'published').length})
          </button>
          <button
            onClick={() => setStatusFilter('draft')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              statusFilter === 'draft'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Drafts ({lessons.filter(l => l.status === 'draft').length})
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Title</th>
                <th className="px-4 py-3.5">Level</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Updated</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredLessons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    <FileText className="mx-auto h-8 w-8 mb-2 opacity-50" />
                    {search || statusFilter !== 'all'
                      ? 'No lessons match your current filters.'
                      : 'No lessons found. Click "Add Lesson" to create one.'}
                  </td>
                </tr>
              ) : (
                filteredLessons.map(lesson => (
                  <tr key={lesson.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-4">
                      <div className="font-medium text-foreground line-clamp-1">
                        {lesson.title}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono mt-0.5">
                        /lessons/{lesson.slug}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <Badge
                        variant={
                          lesson.level === 'beginner'
                            ? 'beginner'
                            : lesson.level === 'intermediate'
                            ? 'intermediate'
                            : 'advanced'
                        }
                        className="capitalize"
                      >
                        {lesson.level}
                      </Badge>
                    </td>

                    <td className="px-4 py-4 text-muted-foreground text-xs">
                      {lesson.categories?.name ? (
                        <span className="rounded-md bg-muted px-2 py-1 font-medium text-foreground">
                          {lesson.categories.name}
                        </span>
                      ) : (
                        <span className="italic text-muted-foreground/60">—</span>
                      )}
                    </td>

                    <td className="px-4 py-4">
                      <Badge
                        variant={lesson.status === 'published' ? 'published' : 'draft'}
                        className="capitalize"
                      >
                        {lesson.status}
                      </Badge>
                    </td>

                    <td className="px-4 py-4 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(lesson.updated_at)}
                    </td>

                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Preview */}
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          title="Preview public lesson"
                        >
                          <Link href={`/lessons/${lesson.slug}`} target="_blank">
                            <Eye className="h-4 w-4 text-muted-foreground" />
                            <span className="sr-only">Preview</span>
                          </Link>
                        </Button>

                        {/* Edit */}
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          title="Edit lesson"
                        >
                          <Link href={`/admin/lessons/${lesson.id}/edit`}>
                            <Edit3 className="h-4 w-4 text-muted-foreground" />
                            <span className="sr-only">Edit</span>
                          </Link>
                        </Button>

                        {/* Publish/Unpublish toggle */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                          onClick={() =>
                            setStatusTarget({
                              lesson,
                              nextStatus: lesson.status === 'published' ? 'draft' : 'published',
                            })
                          }
                        >
                          {lesson.status === 'published' ? 'Unpublish' : 'Publish'}
                        </Button>

                        {/* Delete */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive/70 hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteTarget(lesson)}
                          title="Delete lesson"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={open => !open && setDeleteTarget(null)}
        title="Delete Lesson?"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This will permanently remove the lesson, its transcript segments, and vocabulary.`}
        confirmLabel="Delete Lesson"
        onConfirm={handleDeleteConfirm}
        loading={isDeleting}
        destructive
      />

      {/* Status Confirmation Dialog */}
      <ConfirmationDialog
        open={!!statusTarget}
        onOpenChange={open => !open && setStatusTarget(null)}
        title={statusTarget?.nextStatus === 'published' ? 'Publish Lesson?' : 'Unpublish Lesson?'}
        description={
          statusTarget?.nextStatus === 'published'
            ? `"${statusTarget?.lesson.title}" will become publicly visible immediately in the lessons library.`
            : `"${statusTarget?.lesson.title}" will be changed to draft and hidden from the public library.`
        }
        confirmLabel={statusTarget?.nextStatus === 'published' ? 'Publish' : 'Move to Draft'}
        onConfirm={handleStatusToggle}
        loading={isUpdatingStatus}
      />
    </div>
  )
}
