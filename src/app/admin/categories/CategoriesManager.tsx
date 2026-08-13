'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Edit2, Plus, Tag, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmationDialog } from '@/components/admin/ConfirmationDialog'
import { createClient } from '@/lib/supabase/client'
import { generateSlug } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import type { Category } from '@/types'

interface CategoriesManagerProps {
  initialCategories: Category[]
}

export function CategoriesManager({ initialCategories }: CategoriesManagerProps) {
  const router = useRouter()
  const supabase = createClient()

  const [categories, setCategories] = useState<Category[]>(initialCategories)

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Delete State
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleStartEdit = (cat: Category) => {
    setEditingId(cat.id)
    setName(cat.name)
    setSlug(cat.slug)
    setDescription(cat.description || '')
  }

  const handleCancel = () => {
    setEditingId(null)
    setName('')
    setSlug('')
    setDescription('')
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast({ title: 'Validation Error', description: 'Category name is required', variant: 'destructive' })
      return
    }

    const catSlug = slug.trim() || generateSlug(name)
    setIsSaving(true)

    try {
      if (editingId) {
        // Update
        const { error } = await supabase
          .from('categories')
          .update({
            name: name.trim(),
            slug: catSlug,
            description: description.trim() || null,
          })
          .eq('id', editingId)

        if (error) throw error

        setCategories(prev =>
          prev.map(c =>
            c.id === editingId
              ? { ...c, name: name.trim(), slug: catSlug, description: description.trim() || null }
              : c
          )
        )
        toast({ title: 'Category Updated', variant: 'success' })
      } else {
        // Create
        const { data, error } = await supabase
          .from('categories')
          .insert({
            name: name.trim(),
            slug: catSlug,
            description: description.trim() || null,
          })
          .select()
          .single()

        if (error) throw error

        setCategories(prev => [...prev, data])
        toast({ title: 'Category Created', variant: 'success' })
      }

      handleCancel()
      router.refresh()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save category'
      toast({ title: 'Error', description: message, variant: 'destructive' })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)

    try {
      const { error } = await supabase.from('categories').delete().eq('id', deleteTarget.id)
      if (error) throw error

      setCategories(prev => prev.filter(c => c.id !== deleteTarget.id))
      toast({ title: 'Category Deleted', variant: 'default' })
      setDeleteTarget(null)
      router.refresh()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete category'
      toast({ title: 'Error', description: message, variant: 'destructive' })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Form column */}
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {editingId ? 'Edit Category' : 'Add Category'}
            </CardTitle>
            <CardDescription>
              {editingId
                ? 'Update category details'
                : 'Create a new topic category for lessons'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Name *</Label>
                <Input
                  id="cat-name"
                  placeholder="e.g. Daily Conversation"
                  value={name}
                  onChange={e => {
                    setName(e.target.value)
                    if (!editingId && !slug) setSlug(generateSlug(e.target.value))
                  }}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-slug">Slug *</Label>
                <Input
                  id="cat-slug"
                  placeholder="daily-conversation"
                  value={slug}
                  onChange={e => setSlug(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-desc">Description</Label>
                <Textarea
                  id="cat-desc"
                  placeholder="Short description..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="min-h-[70px]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="submit" disabled={isSaving} className="flex-1">
                  {isSaving ? 'Saving...' : editingId ? 'Update' : 'Add Category'}
                </Button>
                {editingId && (
                  <Button type="button" variant="outline" onClick={handleCancel}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* List column */}
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Existing Categories ({categories.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {categories.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Tag className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p>No categories yet. Create your first category on the left.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {categories.map(cat => (
                  <div
                    key={cat.id}
                    className="py-3.5 flex items-center justify-between gap-3 group"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">{cat.name}</span>
                        <span className="text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                          {cat.slug}
                        </span>
                      </div>
                      {cat.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1">{cat.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleStartEdit(cat)}
                      >
                        <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="sr-only">Edit category</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-destructive/70 hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setDeleteTarget(cat)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span className="sr-only">Delete category</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={open => !open && setDeleteTarget(null)}
        title="Delete Category?"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? Lessons in this category will become uncategorized.`}
        confirmLabel="Delete Category"
        onConfirm={handleDelete}
        loading={isDeleting}
        destructive
      />
    </div>
  )
}
