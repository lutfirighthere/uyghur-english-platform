import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowRight, BookOpen, Globe, Users } from 'lucide-react'
import { Header } from '@/components/public/Header'
import { Footer } from '@/components/public/Footer'
import { LessonCard } from '@/components/public/LessonCard'
import { EmptyState } from '@/components/public/EmptyState'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Uyghur English Learning Platform',
  description:
    'Learn English through video lessons with bilingual English and Uyghur transcripts. Designed for Uyghur speakers of all levels.',
}

export default async function HomePage() {
  const supabase = await createClient()

  // Fetch recent published lessons
  const { data: lessons } = await supabase
    .from('lessons')
    .select('*, categories(name)')
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(6)

  const recentLessons = lessons ?? []

  // Fetch lesson counts by level for stats
  const { data: levelCounts } = await supabase
    .from('lessons')
    .select('level')
    .eq('status', 'published')

  const counts = {
    beginner: levelCounts?.filter(l => l.level === 'beginner').length ?? 0,
    intermediate: levelCounts?.filter(l => l.level === 'intermediate').length ?? 0,
    advanced: levelCounts?.filter(l => l.level === 'advanced').length ?? 0,
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        {/* ── Hero ─────────────────────────────────────────── */}
        <section className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-indigo-50/50 py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary">
                <Globe className="h-3.5 w-3.5" />
                Bilingual English–Uyghur Learning
              </div>
              <h1 className="mb-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl text-balance">
                Learn English through{' '}
                <span className="text-primary">real conversations</span> and video lessons
              </h1>
              <p className="mb-8 text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                Each lesson includes an embedded video with a bilingual transcript — English and
                Uyghur side by side — so you can follow along and understand every word.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <Link href="/lessons" id="hero-start-learning">
                    Start Learning
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                  <Link href="/about" id="hero-learn-more">
                    About This Platform
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ── Level Cards ──────────────────────────────────── */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 text-center">
              <h2 className="text-2xl font-bold tracking-tight">Choose Your Level</h2>
              <p className="mt-2 text-muted-foreground">
                Start where you feel comfortable and progress at your own pace.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              {[
                {
                  level: 'beginner',
                  label: 'Beginner',
                  color: 'bg-emerald-50 border-emerald-200',
                  iconColor: 'text-emerald-600 bg-emerald-100',
                  description: 'Simple vocabulary, basic phrases, everyday conversations.',
                  count: counts.beginner,
                },
                {
                  level: 'intermediate',
                  label: 'Intermediate',
                  color: 'bg-amber-50 border-amber-200',
                  iconColor: 'text-amber-600 bg-amber-100',
                  description: 'More complex grammar, wider vocabulary, longer dialogues.',
                  count: counts.intermediate,
                },
                {
                  level: 'advanced',
                  label: 'Advanced',
                  color: 'bg-rose-50 border-rose-200',
                  iconColor: 'text-rose-600 bg-rose-100',
                  description: 'Nuanced language, idiomatic expressions, academic content.',
                  count: counts.advanced,
                },
              ].map(({ level, label, color, iconColor, description, count }) => (
                <Link
                  key={level}
                  href={`/lessons?level=${level}`}
                  className={`group rounded-2xl border p-6 transition-all hover:shadow-md hover:-translate-y-0.5 ${color}`}
                  id={`level-card-${level}`}
                >
                  <div className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl ${iconColor}`}>
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">{label}</h3>
                  <p className="mb-4 text-sm text-muted-foreground leading-relaxed">{description}</p>
                  <div className="flex items-center gap-1 text-sm font-medium text-foreground group-hover:gap-2 transition-all">
                    {count > 0 ? `${count} lesson${count !== 1 ? 's' : ''}` : 'View lessons'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── Recent Lessons ───────────────────────────────── */}
        <section className="bg-muted/30 py-16 sm:py-20 border-t border-border/60">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Recent Lessons</h2>
                <p className="mt-1 text-muted-foreground">
                  The latest lessons added to the platform.
                </p>
              </div>
              {recentLessons.length > 0 && (
                <Button asChild variant="outline" className="hidden sm:flex">
                  <Link href="/lessons">View All</Link>
                </Button>
              )}
            </div>

            {recentLessons.length === 0 ? (
              <EmptyState
                title="No lessons published yet"
                description="No lessons have been published yet. Check back soon — new lessons are being added regularly."
              />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {recentLessons.map(lesson => (
                    <LessonCard key={lesson.id} lesson={lesson} />
                  ))}
                </div>
                <div className="mt-8 text-center sm:hidden">
                  <Button asChild variant="outline">
                    <Link href="/lessons">View All Lessons</Link>
                  </Button>
                </div>
              </>
            )}
          </div>
        </section>

        {/* ── Mission Section ──────────────────────────────── */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                <Users className="h-7 w-7 text-primary" />
              </div>
              <h2 className="mb-4 text-2xl font-bold tracking-tight">Our Mission</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                This platform was created to help Uyghur speakers access high-quality English
                learning materials in their own language. By pairing video lessons with
                bilingual transcripts, learners can connect English words and phrases directly
                to their Uyghur meaning.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                All lessons are free and designed to be accessible on phones, tablets, and
                computers — no account required to start learning.
              </p>
              <div className="mt-8">
                <Button asChild variant="outline">
                  <Link href="/about">Read More About Us</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
