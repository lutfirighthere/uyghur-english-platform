import type { VocabularyItem } from '@/types'

interface VocabularyListProps {
  items: VocabularyItem[]
}

export function VocabularyList({ items }: VocabularyListProps) {
  if (!items || items.length === 0) return null

  return (
    <div className="space-y-3" role="list" aria-label="Lesson vocabulary">
      {items.map(item => (
        <div
          key={item.id}
          role="listitem"
          className="rounded-xl border border-border bg-card p-4 space-y-2"
        >
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="space-y-0.5 flex-1 min-w-0">
              <p className="font-semibold text-base text-foreground">{item.english_text}</p>
              {item.definition && (
                <p className="text-sm text-muted-foreground">{item.definition}</p>
              )}
            </div>
            {item.uyghur_text && (
              <p dir="rtl" lang="ug" className="text-base font-medium text-foreground shrink-0">
                {item.uyghur_text}
              </p>
            )}
          </div>
          {item.example_sentence && (
            <div className="border-t border-border/60 pt-2">
              <p className="text-sm text-muted-foreground italic">
                <span className="not-italic font-medium text-foreground text-xs mr-1.5">
                  Example:
                </span>
                {item.example_sentence}
              </p>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
