-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- CATEGORIES
-- ============================================================
CREATE TABLE IF NOT EXISTS categories (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS categories_slug_idx ON categories(slug);

-- ============================================================
-- LESSONS
-- ============================================================
CREATE TABLE IF NOT EXISTS lessons (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  youtube_url TEXT NOT NULL,
  youtube_video_id TEXT,
  thumbnail_url TEXT,
  level TEXT NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  sort_order INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS lessons_slug_idx ON lessons(slug);
CREATE INDEX IF NOT EXISTS lessons_status_idx ON lessons(status);
CREATE INDEX IF NOT EXISTS lessons_level_idx ON lessons(level);
CREATE INDEX IF NOT EXISTS lessons_category_idx ON lessons(category_id);
CREATE INDEX IF NOT EXISTS lessons_published_at_idx ON lessons(published_at DESC);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_lessons_updated_at
  BEFORE UPDATE ON lessons
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- TRANSCRIPT SEGMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS transcript_segments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  start_time NUMERIC NOT NULL,  -- seconds
  end_time NUMERIC,             -- seconds
  english_text TEXT NOT NULL DEFAULT '',
  uyghur_text TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS transcript_lesson_idx ON transcript_segments(lesson_id);
CREATE INDEX IF NOT EXISTS transcript_sort_idx ON transcript_segments(lesson_id, sort_order);

-- ============================================================
-- VOCABULARY
-- ============================================================
CREATE TABLE IF NOT EXISTS vocabulary (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  english_text TEXT NOT NULL,
  uyghur_text TEXT,
  definition TEXT,
  example_sentence TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS vocabulary_lesson_idx ON vocabulary(lesson_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE transcript_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary ENABLE ROW LEVEL SECURITY;

-- Helper function: is the current user an admin?
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- PROFILES policies
CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT USING (is_admin());

CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "Service role can insert profiles" ON profiles
  FOR INSERT WITH CHECK (true);

-- CATEGORIES policies
CREATE POLICY "Anyone can view categories" ON categories
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage categories" ON categories
  FOR ALL USING (is_admin());

-- LESSONS policies
CREATE POLICY "Anyone can view published lessons" ON lessons
  FOR SELECT USING (status = 'published');

CREATE POLICY "Admins can view all lessons" ON lessons
  FOR SELECT USING (is_admin());

CREATE POLICY "Admins can create lessons" ON lessons
  FOR INSERT WITH CHECK (is_admin());

CREATE POLICY "Admins can update lessons" ON lessons
  FOR UPDATE USING (is_admin());

CREATE POLICY "Admins can delete lessons" ON lessons
  FOR DELETE USING (is_admin());

-- TRANSCRIPT SEGMENTS policies
CREATE POLICY "Anyone can view transcript of published lessons" ON transcript_segments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM lessons
      WHERE lessons.id = transcript_segments.lesson_id
      AND lessons.status = 'published'
    )
  );

CREATE POLICY "Admins can view all transcript segments" ON transcript_segments
  FOR SELECT USING (is_admin());

CREATE POLICY "Admins can manage transcript segments" ON transcript_segments
  FOR ALL USING (is_admin());

-- VOCABULARY policies
CREATE POLICY "Anyone can view vocabulary of published lessons" ON vocabulary
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM lessons
      WHERE lessons.id = vocabulary.lesson_id
      AND lessons.status = 'published'
    )
  );

CREATE POLICY "Admins can view all vocabulary" ON vocabulary
  FOR SELECT USING (is_admin());

CREATE POLICY "Admins can manage vocabulary" ON vocabulary
  FOR ALL USING (is_admin());

-- ============================================================
-- TRIGGER: Auto-create profile on signup
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, role)
  VALUES (NEW.id, NEW.email, 'admin')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();
