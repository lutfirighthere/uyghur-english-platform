import type { Metadata } from 'next'
import { Inter, Noto_Naskh_Arabic } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/toaster'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const notoNaskhArabic = Noto_Naskh_Arabic({
  subsets: ['arabic'],
  variable: '--font-arabic',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
})

export const metadata: Metadata = {
  title: {
    default: 'Uyghur English Learning Platform',
    template: '%s | Uyghur English Learning',
  },
  description:
    'Learn English through video lessons with bilingual English and Uyghur transcripts. Designed for Uyghur speakers.',
  keywords: ['English learning', 'Uyghur', 'ESL', 'video lessons', 'bilingual'],
  openGraph: {
    type: 'website',
    siteName: 'Uyghur English Learning Platform',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${notoNaskhArabic.variable}`}>
      <body className="min-h-screen flex flex-col font-sans antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  )
}
