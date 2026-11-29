ALTER TABLE surprises
  ADD COLUMN IF NOT EXISTS occasion TEXT NOT NULL DEFAULT 'Birthday';

ALTER TABLE surprises
  ADD COLUMN IF NOT EXISTS custom_occasion TEXT;

ALTER TABLE surprises
  ALTER COLUMN birthday_date DROP NOT NULL;
