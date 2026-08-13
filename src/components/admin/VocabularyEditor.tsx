'use client'

import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import type { VocabularyItem } from '@/types'

export type VocabDraft = Omit<VocabularyItem, 'id' | 'lesson_id'> & { id: string }

interface VocabularyEditorProps {
  items: VocabDraft[]
  onChange: (items: VocabDraft[]) => void
}

function generateId() {
  return `draft-${Math.random().toString(36).slice(2)}`
}

export function VocabularyEditor({ items, onChange }: VocabularyEditorProps) {
  const addItem = () => {
    onChange([
      ...items,
      {
        id: generateId(),
        english_text: '',
        uyghur_text: '',
        definition: '',
        example_sentence: '',
        sort_order: items.length,
      },
    ])
  }

  const removeItem = (id: string) => {
    onChange(
      items.filter(i => i.id !== id).map((item, idx) => ({ ...item, sort_order: idx }))
    )
  }

  const updateItem = (id: string, field: keyof VocabDraft, value: string) => {
    onChange(items.map(i => (i.id === id ? { ...i, [field]: value } : i)))
  }

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6 rounded-lg border border-dashed border-border">
          No vocabulary added yet. Click the button below to add words.
        </p>
      ) : (
        <div className="space-y-4 max-h-[600px] overflow-y-auto pr-0.5">
          {items.map((item, index) => (
            <div key={item.id} className="rounded-lg border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Word {index + 1}
                </span>
                <button
                  onClick={() => removeItem(item.id)}
                  className="text-muted-foreground hover:text-destructive transition-colors p-1"
                  aria-label={`Remove vocabulary item ${index + 1}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor={`vocab-en-${item.id}`} className="text-xs">
                    English word / phrase{' '}
                    <span className="text-destructive" aria-label="required">*</span>
                  </Label>
                  <Input
                    id={`vocab-en-${item.id}`}
                    value={item.english_text}
                    onChange={e => updateItem(item.id, 'english_text', e.target.value)}
                    className="mt-1 text-sm h-9"
                    placeholder="English…"
                    required
                    aria-label={`Vocabulary ${index + 1} English text`}
                  />
                </div>
                <div>
                  <Label htmlFor={`vocab-ug-${item.id}`} className="text-xs">
                    Uyghur translation
                  </Label>
                  <Input
                    id={`vocab-ug-${item.id}`}
                    dir="rtl"
                    lang="ug"
                    value={item.uyghur_text ?? ''}
                    onChange={e => updateItem(item.id, 'uyghur_text', e.target.value)}
                    className="mt-1 text-sm h-9"
                    placeholder="ئۇيغۇرچە…"
                    aria-label={`Vocabulary ${index + 1} Uyghur text`}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor={`vocab-def-${item.id}`} className="text-xs">
                  Definition (optional)
                </Label>
                <Input
                  id={`vocab-def-${item.id}`}
                  value={item.definition ?? ''}
                  onChange={e => updateItem(item.id, 'definition', e.target.value)}
                  className="mt-1 text-sm h-9"
                  placeholder="Short definition…"
                  aria-label={`Vocabulary ${index + 1} definition`}
                />
              </div>

              <div>
                <Label htmlFor={`vocab-ex-${item.id}`} className="text-xs">
                  Example sentence (optional)
                </Label>
                <Textarea
                  id={`vocab-ex-${item.id}`}
                  value={item.example_sentence ?? ''}
                  onChange={e => updateItem(item.id, 'example_sentence', e.target.value)}
                  className="mt-1 text-sm min-h-[52px]"
                  placeholder="Example sentence using this word…"
                  aria-label={`Vocabulary ${index + 1} example sentence`}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <Button type="button" variant="outline" onClick={addItem} className="w-full gap-2">
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add Vocabulary
      </Button>
    </div>
  )
}
