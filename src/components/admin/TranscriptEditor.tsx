'use client'

import { useState, useCallback } from 'react'
import { Plus, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { parseSRT, parseVTT, parsePlainTextTranscript } from '@/lib/utils'
import type { TranscriptSegment } from '@/types'

export type SegmentDraft = Omit<TranscriptSegment, 'id' | 'lesson_id'> & { id: string }

interface TranscriptEditorProps {
  segments: SegmentDraft[]
  onChange: (segments: SegmentDraft[]) => void
}

function generateId() {
  return `draft-${Math.random().toString(36).slice(2)}`
}

export function TranscriptEditor({ segments, onChange }: TranscriptEditorProps) {
  const [fileError, setFileError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  const addSegment = () => {
    const last = segments[segments.length - 1]
    const newStart = last ? (last.end_time ?? last.start_time + 5) : 0
    onChange([
      ...segments,
      {
        id: generateId(),
        start_time: newStart,
        end_time: newStart + 5,
        english_text: '',
        uyghur_text: '',
        sort_order: segments.length,
      },
    ])
  }

  const removeSegment = (id: string) => {
    onChange(
      segments.filter(s => s.id !== id).map((s, i) => ({ ...s, sort_order: i }))
    )
  }

  const updateSegment = (
    id: string,
    field: keyof SegmentDraft,
    value: string | number | null
  ) => {
    onChange(segments.map(s => (s.id === id ? { ...s, [field]: value } : s)))
  }

  const handleFileUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      setFileError(null)
      setImporting(true)

      try {
        const text = await file.text()
        const ext = file.name.split('.').pop()?.toLowerCase()
        let parsed: SegmentDraft[] = []

        if (ext === 'srt') {
          parsed = parseSRT(text).map((s, i) => ({
            ...s,
            id: generateId(),
            sort_order: i,
          }))
        } else if (ext === 'vtt') {
          parsed = parseVTT(text).map((s, i) => ({
            ...s,
            id: generateId(),
            sort_order: i,
          }))
        } else if (ext === 'txt') {
          parsed = parsePlainTextTranscript(text).map((s, i) => ({
            ...s,
            end_time: s.end_time ?? null,
            id: generateId(),
            sort_order: i,
          }))
        } else {
          setFileError('Unsupported file format. Please use .srt, .vtt, or .txt')
          return
        }

        if (parsed.length === 0) {
          setFileError('No transcript segments could be parsed from this file.')
          return
        }

        onChange(parsed)
      } catch {
        setFileError('Failed to read the file. Please try again.')
      } finally {
        setImporting(false)
        e.target.value = ''
      }
    },
    [onChange]
  )

  const missingUyghur = segments.filter(s => !s.uyghur_text).length

  return (
    <div className="space-y-4">
      {/* File import */}
      <div className="rounded-lg border border-dashed border-border bg-muted/30 p-4">
        <Label htmlFor="transcript-file" className="flex items-center gap-2 cursor-pointer mb-2">
          <Upload className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <span className="text-sm font-medium">
            Import transcript file (.srt, .vtt, .txt)
          </span>
        </Label>
        <input
          id="transcript-file"
          type="file"
          accept=".srt,.vtt,.txt"
          onChange={handleFileUpload}
          className="block w-full text-sm text-muted-foreground file:mr-4 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
          aria-label="Upload transcript file"
          aria-describedby={fileError ? 'file-error' : undefined}
        />
        {importing && (
          <p className="mt-2 text-xs text-muted-foreground">Parsing transcript…</p>
        )}
        {fileError && (
          <p id="file-error" role="alert" className="mt-2 text-xs text-destructive">
            {fileError}
          </p>
        )}
      </div>

      {/* Stats */}
      {segments.length > 0 && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
          <span>
            <span className="font-medium text-foreground">{segments.length}</span>{' '}
            segment{segments.length !== 1 ? 's' : ''} detected
          </span>
          {missingUyghur > 0 && (
            <span className="text-amber-600 font-medium">
              · {missingUyghur} segment{missingUyghur !== 1 ? 's' : ''} missing Uyghur translation
            </span>
          )}
        </div>
      )}

      {/* Segment list */}
      <div className="space-y-3 max-h-[600px] overflow-y-auto pr-0.5">
        {segments.map((seg, index) => (
          <div
            key={seg.id}
            className="rounded-lg border border-border bg-card p-4 space-y-3"
          >
            {/* Time controls */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <Label htmlFor={`seg-start-${seg.id}`} className="text-xs w-9 shrink-0">
                  Start
                </Label>
                <Input
                  id={`seg-start-${seg.id}`}
                  type="number"
                  step="0.001"
                  min="0"
                  value={seg.start_time}
                  onChange={e =>
                    updateSegment(seg.id, 'start_time', parseFloat(e.target.value) || 0)
                  }
                  className="w-24 text-xs h-8"
                  aria-label={`Segment ${index + 1} start time (seconds)`}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <Label htmlFor={`seg-end-${seg.id}`} className="text-xs w-9 shrink-0">
                  End
                </Label>
                <Input
                  id={`seg-end-${seg.id}`}
                  type="number"
                  step="0.001"
                  min="0"
                  value={seg.end_time ?? ''}
                  onChange={e =>
                    updateSegment(
                      seg.id,
                      'end_time',
                      e.target.value ? parseFloat(e.target.value) : null
                    )
                  }
                  className="w-24 text-xs h-8"
                  placeholder="optional"
                  aria-label={`Segment ${index + 1} end time (seconds)`}
                />
              </div>
              <button
                onClick={() => removeSegment(seg.id)}
                className="ml-auto text-muted-foreground hover:text-destructive transition-colors p-1"
                aria-label={`Remove segment ${index + 1}`}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Text */}
            <div className="space-y-2">
              <div>
                <Label htmlFor={`seg-en-${seg.id}`} className="text-xs">
                  English text
                </Label>
                <Textarea
                  id={`seg-en-${seg.id}`}
                  value={seg.english_text}
                  onChange={e => updateSegment(seg.id, 'english_text', e.target.value)}
                  className="mt-1 min-h-[56px] text-sm"
                  placeholder="English text…"
                  aria-label={`Segment ${index + 1} English text`}
                />
              </div>
              <div>
                <Label htmlFor={`seg-ug-${seg.id}`} className="text-xs">
                  Uyghur translation
                </Label>
                <Textarea
                  id={`seg-ug-${seg.id}`}
                  dir="rtl"
                  lang="ug"
                  value={seg.uyghur_text ?? ''}
                  onChange={e => updateSegment(seg.id, 'uyghur_text', e.target.value)}
                  className="mt-1 min-h-[56px] text-sm"
                  placeholder="ئۇيغۇرچە تەرجىمە…"
                  aria-label={`Segment ${index + 1} Uyghur translation`}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <Button type="button" variant="outline" onClick={addSegment} className="w-full gap-2">
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add Segment
      </Button>
    </div>
  )
}
