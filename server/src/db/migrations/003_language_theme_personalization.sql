ALTER TABLE surprises DROP CONSTRAINT IF EXISTS surprises_relationship_check;
ALTER TABLE surprises DROP CONSTRAINT IF EXISTS surprises_constraint_1;

ALTER TABLE surprises
  ADD CONSTRAINT surprises_relationship_check
    CHECK (
      relationship IN (
        'Best Friend',
        'Partner',
        'Parent',
        'Family',
        'Sibling',
        'Custom',
        'Other'
      )
    );

ALTER TABLE surprises ADD COLUMN IF NOT EXISTS custom_relationship TEXT;

ALTER TABLE surprises
  ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'en'
    CHECK (language IN ('en', 'hi'));

ALTER TABLE surprises ADD COLUMN IF NOT EXISTS final_message TEXT;
