# Uyghur English Learning Platform

A modern, responsive bilingual English learning platform designed specifically for Uyghur speakers.

---

## Features

### 🌐 Public Learner Website
- **Home Page (`/`)**: Welcoming hero section, learning level selectors (Beginner, Intermediate, Advanced), recently published lessons, and mission statement.
- **Lessons Library (`/lessons`)**: Full responsive catalog with instant keyword search, level filtering, category filtering, and pagination.
- **Interactive Lesson Page (`/lessons/[slug]`)**:
  - Embedded YouTube video player.
  - Interactive bilingual transcript viewer with English, Uyghur (proper RTL support), and side-by-side modes.
  - Interactive timestamp seeking: click any timestamp to jump the video directly to that segment.
  - Vocabulary section with definitions, Uyghur translations, and example sentences.
  - Previous / Next lesson navigation.
- **About Page (`/about`)**: Information on the organization's mission, audience, and learning approach.

### 🔒 Admin Dashboard (`/admin`)
- **Protected by Supabase Auth**: Only authenticated administrators can access.
- **Dashboard Overview (`/admin`)**: Real-time stats (total lessons, published, drafts, categories) and empty state prompts.
- **Lesson Management (`/admin/lessons`)**: Search, filter, preview, publish/unpublish toggle, edit, and deletion with confirmation dialogs.
- **Add / Edit Lesson (`/admin/lessons/new` & `/admin/lessons/[id]/edit`)**:
  - Form validation with automatic slug and YouTube thumbnail extraction.
  - **Transcript Editor**: Upload `.srt`, `.vtt`, or `.txt` subtitle files for automatic parsing of timestamped segments, or add/reorder segments manually.
  - **Uyghur Translation Editor**: Directional RTL text support for Arabic-script Uyghur.
  - **Vocabulary Editor**: Dynamic addition of vocabulary items with English, Uyghur, definition, and example sentences.
  - Draft / Publish workflow.
- **Import Hub (`/admin/import`)**:
  - Single Lesson + Subtitle Importer with segment preview and translation gap alerts.
  - Bulk CSV Importer with validation table and downloadable example template.
- **Categories Manager (`/admin/categories`)**: Create, update, and manage topic categories.

---

## Getting Started

### 1. Configure Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Go to the **SQL Editor** in your Supabase dashboard and run the script in [`supabase/schema.sql`](./supabase/schema.sql).
3. Copy your project URL and anon public key from **Project Settings > API**.
4. Update `.env.local` in the project root:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 2. Create Your Admin User

1. In your Supabase dashboard, navigate to **Authentication > Users** and click **Add User**.
2. Create an admin email and password.
3. Sign in at `http://localhost:3000/admin/login`.

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the learner website or [http://localhost:3000/admin](http://localhost:3000/admin) for the admin portal.

---

## Technology Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4 with custom RTL and typography support
- **Components**: Radix UI Primitives, Lucide Icons, CVA
- **Backend & Auth**: Supabase (PostgreSQL with Row Level Security)
- **Video**: YouTube IFrame API
