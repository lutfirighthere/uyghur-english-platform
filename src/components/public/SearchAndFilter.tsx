'use client'

import { useCallback, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import type { Category } from '@/types'

interface SearchAndFilterProps {
  categories: Category[]
}

export function SearchAndFilter({ categories }: SearchAndFilterProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')

  const updateParams = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) {
        params.set(key, value)
      } else {
        params.delete(key)
      }
      params.delete('page')
      router.push(`/lessons?${params.toString()}`)
    },
    [router, searchParams]
  )

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    updateParams('q', query || null)
  }

  const activeLevel = searchParams.get('level')
  const activeCat = searchParams.get('category')
  const hasFilters = !!(query || activeLevel || activeCat)

  const clearAll = () => {
    setQuery('')
    router.push('/lessons')
  }

  return (
    <div className="space-y-5">
      {/* Search */}
      <form onSubmit={handleSearch} className="relative" role="search">
        <Search
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none"
          aria-hidden="true"
        />
        <Input
          id="lesson-search"
          type="search"
          placeholder="Search lessons..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          className="pl-9 pr-4"
          aria-label="Search lessons by title or description"
        />
      </form>

      {/* Level Filter */}
      <div className="space-y-2" role="group" aria-label="Filter by level">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Level
        </p>
        <div className="flex flex-wrap gap-2">
          {(['beginner', 'intermediate', 'advanced'] as const).map(level => (
            <button
              key={level}
              onClick={() =>
                updateParams('level', activeLevel === level ? null : level)
              }
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors capitalize ${
                activeLevel === level
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              }`}
              aria-pressed={activeLevel === level}
            >
              {level.charAt(0).toUpperCase() + level.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter */}
      {categories.length > 0 && (
        <div className="space-y-2" role="group" aria-label="Filter by category">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Category
          </p>
          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() =>
                  updateParams('category', activeCat === cat.slug ? null : cat.slug)
                }
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  activeCat === cat.slug
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                }`}
                aria-pressed={activeCat === cat.slug}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clear */}
      {hasFilters && (
        <button
          onClick={clearAll}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Clear all filters"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Clear all filters
        </button>
      )}
    </div>
  )
}
