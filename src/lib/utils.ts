import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function extractYouTubeVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/,
  ]
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }
  return null
}

export function getYouTubeThumbnail(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
}

export function formatSeconds(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${m}:${String(s).padStart(2, '0')}`
}

export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export function parseSRT(content: string) {
  const segments: Array<{
    start_time: number
    end_time: number
    english_text: string
    uyghur_text: string
    sort_order: number
  }> = []

  const blocks = content.trim().split(/\n\s*\n/)
  let order = 0

  for (const block of blocks) {
    const lines = block.trim().split('\n')
    if (lines.length < 3) continue

    const timeLine = lines[1]
    const timeMatch = timeLine.match(
      /(\d{2}):(\d{2}):(\d{2})[,\.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,\.](\d{3})/
    )
    if (!timeMatch) continue

    const startTime =
      parseInt(timeMatch[1]) * 3600 +
      parseInt(timeMatch[2]) * 60 +
      parseInt(timeMatch[3]) +
      parseInt(timeMatch[4]) / 1000

    const endTime =
      parseInt(timeMatch[5]) * 3600 +
      parseInt(timeMatch[6]) * 60 +
      parseInt(timeMatch[7]) +
      parseInt(timeMatch[8]) / 1000

    const text = lines.slice(2).join(' ').trim()
    if (!text) continue

    segments.push({
      start_time: startTime,
      end_time: endTime,
      english_text: text,
      uyghur_text: '',
      sort_order: order++,
    })
  }

  return segments
}

export function parseVTT(content: string) {
  const segments: Array<{
    start_time: number
    end_time: number
    english_text: string
    uyghur_text: string
    sort_order: number
  }> = []

  const lines = content.split('\n')
  let order = 0
  let i = 0

  // Skip WEBVTT header
  while (i < lines.length && !lines[i].includes('-->')) {
    i++
  }

  while (i < lines.length) {
    const line = lines[i].trim()
    if (line.includes('-->')) {
      const timeMatch = line.match(
        /(\d{2}):(\d{2}):(\d{2})[\.,](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[\.,](\d{3})/
      ) || line.match(
        /(\d{2}):(\d{2})[\.,](\d{3})\s*-->\s*(\d{2}):(\d{2})[\.,](\d{3})/
      )

      if (timeMatch) {
        let startTime: number, endTime: number

        if (timeMatch.length === 9) {
          // HH:MM:SS format
          startTime =
            parseInt(timeMatch[1]) * 3600 +
            parseInt(timeMatch[2]) * 60 +
            parseInt(timeMatch[3]) +
            parseInt(timeMatch[4]) / 1000
          endTime =
            parseInt(timeMatch[5]) * 3600 +
            parseInt(timeMatch[6]) * 60 +
            parseInt(timeMatch[7]) +
            parseInt(timeMatch[8]) / 1000
        } else {
          // MM:SS format
          startTime =
            parseInt(timeMatch[1]) * 60 +
            parseInt(timeMatch[2]) +
            parseInt(timeMatch[3]) / 1000
          endTime =
            parseInt(timeMatch[4]) * 60 +
            parseInt(timeMatch[5]) +
            parseInt(timeMatch[6]) / 1000
        }

        i++
        const textLines: string[] = []
        while (i < lines.length && lines[i].trim() !== '') {
          const t = lines[i].trim()
          // Strip VTT tags like <00:00:00.000><c></c>
          const cleaned = t.replace(/<[^>]+>/g, '').trim()
          if (cleaned) textLines.push(cleaned)
          i++
        }

        if (textLines.length > 0) {
          segments.push({
            start_time: startTime,
            end_time: endTime,
            english_text: textLines.join(' '),
            uyghur_text: '',
            sort_order: order++,
          })
        }
      }
    }
    i++
  }

  return segments
}

export function parsePlainTextTranscript(content: string) {
  const segments: Array<{
    start_time: number
    end_time: number | null
    english_text: string
    uyghur_text: string
    sort_order: number
  }> = []

  const lines = content.split('\n').filter(l => l.trim())
  let order = 0

  for (const line of lines) {
    segments.push({
      start_time: order * 5, // Spread out 5s apart
      end_time: null,
      english_text: line.trim(),
      uyghur_text: '',
      sort_order: order++,
    })
  }

  return segments
}
