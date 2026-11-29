CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS surprises (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  relationship TEXT NOT NULL CHECK (relationship IN ('Best Friend', 'Partner', 'Sibling', 'Parent', 'Other')),
  birthday_date TEXT NOT NULL,
  personal_intro TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  theme_preset TEXT NOT NULL DEFAULT 'pastel-pop',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_surprises_user_id ON surprises(user_id);
CREATE INDEX IF NOT EXISTS idx_surprises_slug ON surprises(slug);

CREATE TABLE IF NOT EXISTS surprise_sections (
  id UUID PRIMARY KEY,
  surprise_id UUID NOT NULL REFERENCES surprises(id) ON DELETE CASCADE,
  section_key TEXT NOT NULL CHECK (
    section_key IN (
      'photo_memories',
      'captions_moments',
      'inside_jokes',
      'friendship_facts',
      'dedicated_song',
      'secret_message'
    )
  ),
  title TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (surprise_id, section_key)
);

CREATE INDEX IF NOT EXISTS idx_surprise_sections_surprise_id ON surprise_sections(surprise_id);

CREATE TABLE IF NOT EXISTS media_assets (
  id UUID PRIMARY KEY,
  surprise_id UUID NOT NULL REFERENCES surprises(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  storage_provider TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  url TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  caption TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_assets_surprise_id ON media_assets(surprise_id);
