'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Papa from 'papaparse'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Upload,
  Video,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { parseSRT, parseVTT, parsePlainTextTranscript, extractYouTubeVideoId, generateSlug } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from '@/hooks/use-toast'
import type { Category, Level } from '@/types'

interface ImportManagerProps {
  categories: Category[]
}

interface ParsedSegment {
  start_time: number
  end_time: number | null
  english_text: string
  uyghur_text: string
  sort_order: number
}

interface CsvRow {
  title: string
  description?: string
  youtube_url: string
  level: string
  category?: string
  thumbnail_url?: string
}

interface ValidatedCsvRow extends CsvRow {
  isValid: boolean
  errors: string[]
  parsedLevel?: Level
  categoryId?: string | null
  videoId?: string | null
}

export function ImportManager({ categories }: ImportManagerProps) {
  const router = useRouter()
  const supabase = createClient()
  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>('single')

  // --- Single Lesson Import State ---
  const [singleTitle, setSingleTitle] = useState('')
  const [singleSlug, setSingleSlug] = useState('')
  const [singleDescription, setSingleDescription] = useState('')
  const [singleYoutubeUrl, setSingleYoutubeUrl] = useState('')
  const [singleLevel, setSingleLevel] = useState<Level>('beginner')
  const [singleCategoryId, setSingleCategoryId] = useState<string>('')
  const [singleSegments, setSingleSegments] = useState<ParsedSegment[]>([])
  const [singleFileName, setSingleFileName] = useState<string | null>(null)
  const [singleParsingError, setSingleParsingError] = useState<string | null>(null)
  const [isSavingSingle, setIsSavingSingle] = useState(false)

  // --- Bulk CSV Import State ---
  const [csvFileName, setCsvFileName] = useState<string | null>(null)
  const [csvRows, setCsvRows] = useState<ValidatedCsvRow[]>([])
  const [csvError, setCsvError] = useState<string | null>(null)
  const [isImportingBulk, setIsImportingBulk] = useState(false)

  // Handle single transcript file
  const handleTranscriptFileUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      setSingleParsingError(null)
      setSingleFileName(file.name)

      try {
        const text = await file.text()
        const ext = file.name.split('.').pop()?.toLowerCase()
        let parsed: ParsedSegment[] = []

        if (ext === 'srt') {
          parsed = parseSRT(text)
        } else if (ext === 'vtt') {
          parsed = parseVTT(text)
        } else if (ext === 'txt') {
          parsed = parsePlainTextTranscript(text)
        } else {
          setSingleParsingError('Unsupported transcript file. Please upload an .srt, .vtt, or .txt file.')
          return
        }

        if (parsed.length === 0) {
          setSingleParsingError('Could not find any readable transcript segments in this file.')
          return
        }

        setSingleSegments(parsed)

        // Suggest title from file name if title is empty
        if (!singleTitle) {
          const rawName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
          const capitalized = rawName.charAt(0).toUpperCase() + rawName.slice(1)
          setSingleTitle(capitalized)
          setSingleSlug(generateSlug(capitalized))
        }
      } catch {
        setSingleParsingError('Error reading transcript file. Please check file format.')
      }
    },
    [singleTitle]
  )

  const handleSaveSingleDraft = async () => {
    if (!singleTitle.trim()) {
      toast({ title: 'Validation Error', description: 'Title is required', variant: 'destructive' })
      return
    }
    if (!singleYoutubeUrl.trim()) {
      toast({ title: 'Validation Error', description: 'YouTube URL is required', variant: 'destructive' })
      return
    }

    const videoId = extractYouTubeVideoId(singleYoutubeUrl)
    if (!videoId) {
      toast({ title: 'Validation Error', description: 'Invalid YouTube URL provided', variant: 'destructive' })
      return
    }

    setIsSavingSingle(true)
    try {
      const lessonSlug = singleSlug.trim() || generateSlug(singleTitle)

      const { data: newLesson, error: lessonError } = await supabase
        .from('lessons')
        .insert({
          title: singleTitle.trim(),
          slug: lessonSlug,
          description: singleDescription.trim() || null,
          youtube_url: singleYoutubeUrl.trim(),
          youtube_video_id: videoId,
          thumbnail_url: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
          level: singleLevel,
          category_id: singleCategoryId || null,
          status: 'draft',
        })
        .select('id')
        .single()

      if (lessonError) throw lessonError

      if (singleSegments.length > 0) {
        const segmentsToInsert = singleSegments.map((seg, idx) => ({
          lesson_id: newLesson.id,
          start_time: seg.start_time,
          end_time: seg.end_time,
          english_text: seg.english_text,
          uyghur_text: seg.uyghur_text || null,
          sort_order: idx,
        }))

        const { error: segError } = await supabase
          .from('transcript_segments')
          .insert(segmentsToInsert)
        if (segError) throw segError
      }

      toast({
        title: 'Lesson Imported Successfully',
        description: `Imported "${singleTitle}" as draft with ${singleSegments.length} transcript segments.`,
        variant: 'success',
      })

      router.push(`/admin/lessons/${newLesson.id}/edit`)
      router.refresh()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save imported lesson'
      toast({ title: 'Import Failed', description: message, variant: 'destructive' })
    } finally {
      setIsSavingSingle(false)
    }
  }

  // Handle CSV upload & parsing
  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setCsvError(null)
    setCsvFileName(file.name)

    Papa.parse<CsvRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: results => {
        if (results.errors.length > 0 && results.data.length === 0) {
          setCsvError(`CSV Parsing error: ${results.errors[0].message}`)
          return
        }

        const categoryMap = new Map<string, string>()
        categories.forEach(c => {
          categoryMap.set(c.slug.toLowerCase(), c.id)
          categoryMap.set(c.name.toLowerCase(), c.id)
        })

        const validated: ValidatedCsvRow[] = results.data.map(row => {
          const errors: string[] = []
          if (!row.title?.trim()) errors.push('Missing title')

          const videoId = extractYouTubeVideoId(row.youtube_url || '')
          if (!videoId) errors.push('Invalid YouTube URL')

          const normLevel = (row.level || '').toLowerCase().trim()
          let parsedLevel: Level | undefined
          if (['beginner', 'intermediate', 'advanced'].includes(normLevel)) {
            parsedLevel = normLevel as Level
          } else {
            errors.push('Level must be: beginner, intermediate, or advanced')
          }

          let categoryId: string | null = null
          if (row.category?.trim()) {
            const catId = categoryMap.get(row.category.toLowerCase().trim())
            if (catId) {
              categoryId = catId
            }
          }

          return {
            ...row,
            isValid: errors.length === 0,
            errors,
            parsedLevel,
            categoryId,
            videoId,
          }
        })

        setCsvRows(validated)
      },
      error: error => {
        setCsvError(`Failed to read CSV: ${error.message}`)
      },
    })
  }

  const handleExecuteBulkImport = async () => {
    const validRows = csvRows.filter(r => r.isValid)
    if (validRows.length === 0) return

    setIsImportingBulk(true)
    try {
      const lessonsToInsert = validRows.map((row, idx) => {
        const slug = generateSlug(row.title) + (idx > 0 ? `-${idx + 1}` : '')
        return {
          title: row.title.trim(),
          slug,
          description: row.description?.trim() || null,
          youtube_url: row.youtube_url.trim(),
          youtube_video_id: row.videoId,
          thumbnail_url:
            row.thumbnail_url?.trim() ||
            (row.videoId ? `https://img.youtube.com/vi/${row.videoId}/hqdefault.jpg` : null),
          level: row.parsedLevel || 'beginner',
          category_id: row.categoryId || null,
          status: 'draft',
        }
      })

      const { error } = await supabase.from('lessons').insert(lessonsToInsert)
      if (error) throw error

      toast({
        title: 'Bulk Import Complete',
        description: `Successfully imported ${validRows.length} lessons as Drafts.`,
        variant: 'success',
      })

      router.push('/admin/lessons')
      router.refresh()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Bulk import failed'
      toast({ title: 'Error during bulk import', description: message, variant: 'destructive' })
    } finally {
      setIsImportingBulk(false)
    }
  }

  const downloadExampleCsv = () => {
    const sample = `title,description,youtube_url,level,category,thumbnail_url\n"Basic Greetings in English","Learn how to say hello and goodbye","https://www.youtube.com/watch?v=dQw4w9WgXcQ","beginner","conversations",""\n"Ordering Food in English","Phrases for restaurants and cafes","https://www.youtube.com/watch?v=dQw4w9WgXcQ","intermediate","everyday",""`
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', 'lessons_import_example.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const missingTranslationsCount = singleSegments.filter(s => !s.uyghur_text?.trim()).length

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-3">
        <button
          onClick={() => setActiveTab('single')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'single'
              ? 'bg-primary text-primary-foreground'
              : 'bg-card border border-border text-muted-foreground hover:text-foreground'
          }`}
        >
          <Video className="h-4 w-4" />
          Single Lesson + Transcript
        </button>
        <button
          onClick={() => setActiveTab('bulk')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'bulk'
              ? 'bg-primary text-primary-foreground'
              : 'bg-card border border-border text-muted-foreground hover:text-foreground'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          Bulk CSV Import
        </button>
      </div>

      {/* ────────────────── SINGLE LESSON IMPORT ────────────────── */}
      {activeTab === 'single' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">1. Upload Transcript & Video</CardTitle>
              <CardDescription>
                Upload a subtitle file (.srt, .vtt, .txt) and provide the YouTube link. The system will auto-parse all timestamped segments.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Transcript file */}
                <div className="space-y-2">
                  <Label htmlFor="single-transcript-upload">Subtitle / Transcript File (.srt, .vtt, .txt)</Label>
                  <div className="border border-dashed border-border rounded-lg p-4 bg-muted/20 text-center">
                    <Input
                      id="single-transcript-upload"
                      type="file"
                      accept=".srt,.vtt,.txt"
                      onChange={handleTranscriptFileUpload}
                      className="cursor-pointer file:cursor-pointer"
                    />
                    {singleFileName && (
                      <p className="mt-2 text-xs font-mono text-primary flex items-center justify-center gap-1">
                        <FileText className="h-3.5 w-3.5" />
                        {singleFileName}
                      </p>
                    )}
                  </div>
                </div>

                {/* YouTube URL */}
                <div className="space-y-2">
                  <Label htmlFor="single-yt-url">YouTube Video URL</Label>
                  <Input
                    id="single-yt-url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={singleYoutubeUrl}
                    onChange={e => setSingleYoutubeUrl(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Must be a valid YouTube watch or share URL.
                  </p>
                </div>
              </div>

              {singleParsingError && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {singleParsingError}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">2. Lesson Metadata</CardTitle>
              <CardDescription>Basic information for the imported lesson.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="single-title">Title *</Label>
                  <Input
                    id="single-title"
                    value={singleTitle}
                    onChange={e => {
                      setSingleTitle(e.target.value)
                      if (!singleSlug) setSingleSlug(generateSlug(e.target.value))
                    }}
                    placeholder="e.g. Asking for Directions"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="single-slug">Slug *</Label>
                  <Input
                    id="single-slug"
                    value={singleSlug}
                    onChange={e => setSingleSlug(e.target.value)}
                    placeholder="asking-for-directions"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="single-level">Level</Label>
                  <Select value={singleLevel} onValueChange={v => setSingleLevel(v as Level)}>
                    <SelectTrigger id="single-level">
                      <SelectValue placeholder="Select level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="single-category">Category</Label>
                  <Select value={singleCategoryId} onValueChange={setSingleCategoryId}>
                    <SelectTrigger id="single-category">
                      <SelectValue placeholder="Select category (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None</SelectItem>
                      {categories.map(cat => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="single-desc">Description</Label>
                <Textarea
                  id="single-desc"
                  value={singleDescription}
                  onChange={e => setSingleDescription(e.target.value)}
                  placeholder="Summary of this lesson..."
                  className="min-h-[70px]"
                />
              </div>
            </CardContent>
          </Card>

          {/* Transcript Review Screen */}
          {singleSegments.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="text-lg">3. Review Parsed Segments</CardTitle>
                    <CardDescription>
                      {singleSegments.length} segments detected and ready for import.
                    </CardDescription>
                  </div>
                  {missingTranslationsCount > 0 ? (
                    <div className="flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {missingTranslationsCount} segments missing Uyghur translation (can be edited after saving)
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      All segments translated
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="max-h-72 overflow-y-auto space-y-2 border border-border rounded-lg p-3 bg-muted/20">
                  {singleSegments.slice(0, 10).map((seg, idx) => (
                    <div
                      key={idx}
                      className="text-xs p-2.5 bg-card rounded border border-border/60 flex flex-col gap-1"
                    >
                      <span className="font-mono text-muted-foreground text-[11px]">
                        Segment #{idx + 1} ({seg.start_time.toFixed(1)}s
                        {seg.end_time ? ` → ${seg.end_time.toFixed(1)}s` : ''})
                      </span>
                      <p className="font-medium text-foreground">{seg.english_text}</p>
                      {seg.uyghur_text ? (
                        <p dir="rtl" lang="ug" className="text-muted-foreground">
                          {seg.uyghur_text}
                        </p>
                      ) : (
                        <span className="italic text-muted-foreground/60">No Uyghur translation yet</span>
                      )}
                    </div>
                  ))}
                  {singleSegments.length > 10 && (
                    <p className="text-xs text-center text-muted-foreground pt-2">
                      ...and {singleSegments.length - 10} more segments.
                    </p>
                  )}
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <Button
                    onClick={handleSaveSingleDraft}
                    disabled={isSavingSingle}
                    className="min-w-[140px]"
                  >
                    {isSavingSingle ? 'Importing...' : 'Save as Draft'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {singleSegments.length === 0 && (
            <div className="flex justify-end">
              <Button
                onClick={handleSaveSingleDraft}
                disabled={isSavingSingle || !singleTitle || !singleYoutubeUrl}
              >
                {isSavingSingle ? 'Importing...' : 'Save Lesson as Draft'}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ────────────────── BULK CSV IMPORT ────────────────── */}
      {activeTab === 'bulk' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <CardTitle className="text-lg">Bulk Upload via CSV</CardTitle>
                  <CardDescription>
                    Import multiple lessons at once. All imported lessons will be saved as <strong>Drafts</strong>.
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={downloadExampleCsv} className="gap-2">
                  <Download className="h-4 w-4" />
                  Download Example CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border border-dashed border-border rounded-lg p-6 bg-muted/20 text-center">
                <Input
                  id="csv-file-upload"
                  type="file"
                  accept=".csv"
                  onChange={handleCsvFileUpload}
                  className="cursor-pointer max-w-sm mx-auto"
                />
                {csvFileName && (
                  <p className="mt-2 text-xs font-mono text-primary flex items-center justify-center gap-1">
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    {csvFileName}
                  </p>
                )}
              </div>

              {csvError && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {csvError}
                </div>
              )}

              {/* Format guidelines */}
              <div className="rounded-lg bg-muted/40 p-4 text-xs space-y-1.5 text-muted-foreground border border-border">
                <p className="font-semibold text-foreground">Expected CSV Columns:</p>
                <p><code className="bg-background px-1 py-0.5 rounded">title</code> (Required): Lesson title</p>
                <p><code className="bg-background px-1 py-0.5 rounded">youtube_url</code> (Required): Full YouTube URL</p>
                <p><code className="bg-background px-1 py-0.5 rounded">level</code> (Required): beginner, intermediate, or advanced</p>
                <p><code className="bg-background px-1 py-0.5 rounded">category</code> (Optional): Category name or slug</p>
                <p><code className="bg-background px-1 py-0.5 rounded">description</code> (Optional): Short description</p>
              </div>
            </CardContent>
          </Card>

          {/* Validation & Preview Table */}
          {csvRows.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Validation & Preview</CardTitle>
                    <CardDescription>
                      {csvRows.filter(r => r.isValid).length} of {csvRows.length} rows valid
                    </CardDescription>
                  </div>
                  {csvRows.some(r => !r.isValid) && (
                    <div className="text-xs text-destructive font-medium">
                      ⚠️ Please fix invalid rows or they will be skipped
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border border-border rounded-lg overflow-x-auto max-h-80 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 border-b border-border font-semibold text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Title</th>
                        <th className="px-3 py-2">Level</th>
                        <th className="px-3 py-2">YouTube URL</th>
                        <th className="px-3 py-2">Validation Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {csvRows.map((row, idx) => (
                        <tr
                          key={idx}
                          className={row.isValid ? 'hover:bg-muted/20' : 'bg-destructive/5'}
                        >
                          <td className="px-3 py-2">
                            {row.isValid ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-destructive" />
                            )}
                          </td>
                          <td className="px-3 py-2 font-medium">{row.title || '<Empty>'}</td>
                          <td className="px-3 py-2 capitalize">{row.level || '<Empty>'}</td>
                          <td className="px-3 py-2 font-mono text-[11px] truncate max-w-[180px]">
                            {row.youtube_url || '<Empty>'}
                          </td>
                          <td className="px-3 py-2">
                            {row.isValid ? (
                              <span className="text-emerald-700 font-medium">Valid</span>
                            ) : (
                              <span className="text-destructive">{row.errors.join(', ')}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    onClick={handleExecuteBulkImport}
                    disabled={isImportingBulk || csvRows.filter(r => r.isValid).length === 0}
                  >
                    {isImportingBulk
                      ? 'Importing...'
                      : `Import ${csvRows.filter(r => r.isValid).length} Valid Lessons as Drafts`}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
