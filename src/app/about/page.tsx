import type { Metadata } from 'next'
import { Header } from '@/components/public/Header'
import { Footer } from '@/components/public/Footer'
import { BookOpen, Users, Target, Mail } from 'lucide-react'

export const metadata: Metadata = {
  title: 'About',
  description:
    'Learn about the Uyghur English Learning Platform — our mission, approach, and who we help.',
}

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-gradient-to-br from-blue-50 to-white py-16 sm:py-20 border-b border-border/60">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 text-center">
            <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
              <BookOpen className="h-7 w-7 text-primary" />
            </div>
            <h1 className="mb-4 text-3xl sm:text-4xl font-bold tracking-tight">About This Platform</h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              We believe language learning should be accessible to everyone. This platform was
              built to help Uyghur speakers develop English language skills through meaningful,
              video-based lessons.
            </p>
          </div>
        </section>

        {/* Content */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-10 sm:gap-12">
              {/* Mission */}
              <div className="flex gap-5">
                <div className="shrink-0 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                  <Target className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h2 className="mb-2 text-xl font-semibold">Our Mission</h2>
                  <p className="text-muted-foreground leading-relaxed">
                    Our mission is to make English education accessible to Uyghur speakers
                    worldwide. We provide free, high-quality video lessons accompanied by
                    bilingual transcripts — helping learners understand spoken English in
                    the context of their own language.
                  </p>
                </div>
              </div>

              {/* Who We Help */}
              <div className="flex gap-5">
                <div className="shrink-0 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50">
                  <Users className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <h2 className="mb-2 text-xl font-semibold">Who We Help</h2>
                  <p className="text-muted-foreground leading-relaxed">
                    This platform is for Uyghur speakers of all ages and backgrounds who want
                    to learn or improve their English. Whether you are a complete beginner or
                    looking to develop more advanced language skills, our lessons are organized
                    to support learners at every level.
                  </p>
                </div>
              </div>

              {/* Learning Approach */}
              <div className="flex gap-5">
                <div className="shrink-0 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50">
                  <BookOpen className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <h2 className="mb-2 text-xl font-semibold">Our Learning Approach</h2>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    Each lesson is built around a real video — a conversation, a talk, or an
                    educational segment. Beneath the video, you'll find a synchronized transcript
                    with both English text and Uyghur translation so you can follow along with
                    full comprehension.
                  </p>
                  <ul className="space-y-1.5 text-sm text-muted-foreground list-disc list-inside">
                    <li>Watch videos at your own pace</li>
                    <li>Follow along with English and Uyghur transcripts</li>
                    <li>Review lesson vocabulary at the end</li>
                    <li>Navigate between lessons easily</li>
                    <li>Works on phones, tablets, and computers</li>
                  </ul>
                </div>
              </div>

              {/* Contact */}
              <div className="flex gap-5">
                <div className="shrink-0 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50">
                  <Mail className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <h2 className="mb-2 text-xl font-semibold">Contact Us</h2>
                  <p className="text-muted-foreground leading-relaxed">
                    Have a question or suggestion? We'd love to hear from you. You can reach
                    us at{' '}
                    <a
                      href="mailto:contact@example.org"
                      className="text-primary hover:underline font-medium"
                    >
                      contact@example.org
                    </a>
                    .
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    <em>
                      Please replace the contact details above with your organization's actual
                      information.
                    </em>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
