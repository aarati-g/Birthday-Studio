import crypto from 'node:crypto';
import { getDb, withTransaction } from '../db/pool.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  DEFAULT_SECTION_DEFINITIONS,
  resolveEffectiveTheme,
  type Occasion,
  type RecipientSurpriseView,
  type Relationship,
  type SectionKey,
  type SurpriseDetail,
  type SurpriseLanguage,
  type SurpriseSection,
  type SurpriseStatus,
  type SurpriseSummary,
} from '../types/domain.js';

interface SurpriseRow {
  id: string;
  user_id: string;
  slug: string;
  title: string;
  recipient_name: string;
  relationship: Relationship;
  custom_relationship: string | null;
  occasion: Occasion;
  custom_occasion: string | null;
  language: SurpriseLanguage;
  birthday_date: string | null;
  personal_intro: string;
  final_message: string | null;
  status: SurpriseStatus;
  theme_preset: string;
  created_at: Date | string;
  updated_at: Date | string;
}

interface SectionRow {
  id: string;
  surprise_id: string;
  section_key: SectionKey;
  title: string;
  content: Record<string, unknown>;
  sort_order: number;
  is_completed: boolean;
  updated_at: Date | string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertValidUuid(id: string): void {
  if (!UUID_REGEX.test(id)) {
    throw new AppError(404, 'SURPRISE_NOT_FOUND', 'Surprise not found.');
  }
}

function toIsoString(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : String(val);
}

function normalizeOptionalDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function generatePrivateSlug(recipientName: string): string {
  const base =
    recipientName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 24) || 'surprise';
  const suffix = crypto.randomBytes(5).toString('hex');
  return `${base}-${suffix}`;
}

function mapSectionRow(row: SectionRow): SurpriseSection {
  return {
    id: row.id,
    surpriseId: row.surprise_id,
    sectionKey: row.section_key,
    title: row.title,
    content: row.content ?? {},
    sortOrder: Number(row.sort_order),
    isCompleted: Boolean(row.is_completed),
    updatedAt: toIsoString(row.updated_at),
  };
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function mapSurpriseSummary(
  row: SurpriseRow,
  completedSections: number,
  totalSections: number
): SurpriseSummary {
  const normalizedDate = normalizeOptionalDate(row.birthday_date);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    recipientName: row.recipient_name,
    relationship: row.relationship,
    customRelationship: row.custom_relationship ?? null,
    occasion: row.occasion ?? 'Birthday',
    customOccasion: row.custom_occasion ?? null,
    language: row.language ?? 'en',
    surpriseDate: normalizedDate,
    birthdayDate: normalizedDate ?? '',
    personalIntro: row.personal_intro,
    finalMessage: row.final_message ?? null,
    status: row.status,
    themePreset: resolveEffectiveTheme(row.theme_preset, row.relationship),
    completedSections,
    totalSections,
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at),
  };
}

export async function listUserSurprises(userId: string): Promise<SurpriseSummary[]> {
  const db = getDb();
  const surprisesResult = await db.query<SurpriseRow>(
    `SELECT id, user_id, slug, title, recipient_name, relationship, custom_relationship,
            occasion, custom_occasion, language, birthday_date, personal_intro, final_message,
            status, theme_preset, created_at, updated_at
     FROM surprises
     WHERE user_id = $1
     ORDER BY updated_at DESC, created_at DESC`,
    [userId]
  );

  if (surprisesResult.rows.length === 0) {
    return [];
  }

  const surpriseIds = surprisesResult.rows.map((r) => r.id);
  const sectionRows = await db.query<{ surprise_id: string; is_completed: boolean }>(
    `SELECT surprise_id, is_completed
     FROM surprise_sections
     WHERE surprise_id = ANY($1::uuid[])`,
    [surpriseIds]
  );

  const counts = new Map<string, { completed: number; total: number }>();
  for (const row of sectionRows.rows) {
    const entry = counts.get(row.surprise_id) ?? { completed: 0, total: 0 };
    entry.total += 1;
    if (row.is_completed) {
      entry.completed += 1;
    }
    counts.set(row.surprise_id, entry);
  }

  return surprisesResult.rows.map((row) => {
    const stat = counts.get(row.id) ?? {
      completed: 0,
      total: DEFAULT_SECTION_DEFINITIONS.length,
    };
    return mapSurpriseSummary(row, stat.completed, stat.total);
  });
}

export async function createSurprise(
  userId: string,
  input: {
    title: string;
    recipientName: string;
    relationship: Relationship;
    customRelationship?: string | null;
    occasion?: Occasion;
    customOccasion?: string | null;
    language?: SurpriseLanguage;
    surpriseDate?: string | null;
    birthdayDate?: string | null;
    personalIntro: string;
    finalMessage?: string | null;
    themePreset?: string;
  }
): Promise<SurpriseDetail> {
  const surpriseId = crypto.randomUUID();
  const slug = generatePrivateSlug(input.recipientName);
  const customRelationship =
    (input.relationship === 'Custom' || input.relationship === 'Other') &&
    input.customRelationship?.trim()
      ? input.customRelationship.trim()
      : null;
  const occasion: Occasion = input.occasion ?? 'Just Because';
  const customOccasion =
    occasion === 'Custom Occasion' && input.customOccasion?.trim()
      ? input.customOccasion.trim()
      : null;
  const language: SurpriseLanguage = input.language ?? 'en';
  const dateValue = normalizeOptionalDate(input.surpriseDate ?? input.birthdayDate);
  const finalMessage = normalizeOptionalText(input.finalMessage);
  const themePreset = resolveEffectiveTheme(input.themePreset, input.relationship);

  return withTransaction(async (client) => {
    const inserted = await client.query<SurpriseRow>(
      `INSERT INTO surprises (
        id, user_id, slug, title, recipient_name, relationship, custom_relationship,
        occasion, custom_occasion, language, birthday_date, personal_intro, final_message,
        status, theme_preset
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'draft', $14)
      RETURNING id, user_id, slug, title, recipient_name, relationship, custom_relationship,
                occasion, custom_occasion, language, birthday_date, personal_intro, final_message,
                status, theme_preset, created_at, updated_at`,
      [
        surpriseId,
        userId,
        slug,
        input.title.trim(),
        input.recipientName.trim(),
        input.relationship,
        customRelationship,
        occasion,
        customOccasion,
        language,
        dateValue,
        input.personalIntro.trim(),
        finalMessage,
        themePreset,
      ]
    );

    const sections: SurpriseSection[] = [];
    for (const def of DEFAULT_SECTION_DEFINITIONS) {
      const sectionId = crypto.randomUUID();
      const secResult = await client.query<SectionRow>(
        `INSERT INTO surprise_sections (
          id, surprise_id, section_key, title, content, sort_order, is_completed
        )
        VALUES ($1, $2, $3, $4, $5::jsonb, $6, FALSE)
        RETURNING id, surprise_id, section_key, title, content, sort_order, is_completed, updated_at`,
        [
          sectionId,
          surpriseId,
          def.sectionKey,
          def.title,
          JSON.stringify(def.content),
          def.sortOrder,
        ]
      );
      sections.push(mapSectionRow(secResult.rows[0]));
    }

    const summary = mapSurpriseSummary(inserted.rows[0], 0, sections.length);
    return { ...summary, sections };
  });
}

export async function getUserSurpriseById(
  userId: string,
  surpriseId: string
): Promise<SurpriseDetail> {
  assertValidUuid(surpriseId);
  const db = getDb();

  const surpriseResult = await db.query<SurpriseRow>(
    `SELECT id, user_id, slug, title, recipient_name, relationship, custom_relationship,
            occasion, custom_occasion, language, birthday_date, personal_intro, final_message,
            status, theme_preset, created_at, updated_at
     FROM surprises
     WHERE id = $1 AND user_id = $2`,
    [surpriseId, userId]
  );

  const row = surpriseResult.rows[0];
  if (!row) {
    throw new AppError(404, 'SURPRISE_NOT_FOUND', 'Surprise not found.');
  }

  const sectionsResult = await db.query<SectionRow>(
    `SELECT id, surprise_id, section_key, title, content, sort_order, is_completed, updated_at
     FROM surprise_sections
     WHERE surprise_id = $1
     ORDER BY sort_order ASC`,
    [surpriseId]
  );

  const sections = sectionsResult.rows.map(mapSectionRow);
  const completedCount = sections.filter((s) => s.isCompleted).length;
  const summary = mapSurpriseSummary(row, completedCount, sections.length);
  return { ...summary, sections };
}

export async function updateUserSurprise(
  userId: string,
  surpriseId: string,
  patch: {
    title?: string;
    recipientName?: string;
    relationship?: Relationship;
    customRelationship?: string | null;
    occasion?: Occasion;
    customOccasion?: string | null;
    language?: SurpriseLanguage;
    surpriseDate?: string | null;
    birthdayDate?: string | null;
    personalIntro?: string;
    finalMessage?: string | null;
    status?: SurpriseStatus;
    themePreset?: string;
  }
): Promise<SurpriseDetail> {
  const existing = await getUserSurpriseById(userId, surpriseId);
  const db = getDb();

  const nextTitle = patch.title !== undefined ? patch.title.trim() : existing.title;
  const nextRecipient =
    patch.recipientName !== undefined ? patch.recipientName.trim() : existing.recipientName;
  const nextRelationship = patch.relationship ?? existing.relationship;
  const nextCustomRelationship =
    nextRelationship === 'Custom' || nextRelationship === 'Other'
      ? patch.customRelationship !== undefined
        ? normalizeOptionalText(patch.customRelationship)
        : existing.customRelationship
      : null;

  const nextOccasion = patch.occasion ?? existing.occasion;
  const nextCustomOccasion =
    nextOccasion === 'Custom Occasion'
      ? patch.customOccasion !== undefined
        ? normalizeOptionalText(patch.customOccasion)
        : existing.customOccasion
      : null;
  const nextLanguage = patch.language ?? existing.language;

  let nextDate: string | null = existing.surpriseDate;
  if (patch.surpriseDate !== undefined) {
    nextDate = normalizeOptionalDate(patch.surpriseDate);
  } else if (patch.birthdayDate !== undefined) {
    nextDate = normalizeOptionalDate(patch.birthdayDate);
  }

  const nextIntro =
    patch.personalIntro !== undefined ? patch.personalIntro.trim() : existing.personalIntro;
  const nextFinalMessage =
    patch.finalMessage !== undefined
      ? normalizeOptionalText(patch.finalMessage)
      : existing.finalMessage;
  const nextStatus = patch.status ?? existing.status;
  const nextThemePreset =
    patch.themePreset !== undefined
      ? resolveEffectiveTheme(patch.themePreset, nextRelationship)
      : existing.themePreset;

  await db.query(
    `UPDATE surprises
     SET title = $1,
         recipient_name = $2,
         relationship = $3,
         custom_relationship = $4,
         occasion = $5,
         custom_occasion = $6,
         language = $7,
         birthday_date = $8,
         personal_intro = $9,
         final_message = $10,
         status = $11,
         theme_preset = $12,
         updated_at = NOW()
     WHERE id = $13 AND user_id = $14`,
    [
      nextTitle,
      nextRecipient,
      nextRelationship,
      nextCustomRelationship,
      nextOccasion,
      nextCustomOccasion,
      nextLanguage,
      nextDate,
      nextIntro,
      nextFinalMessage,
      nextStatus,
      nextThemePreset,
      surpriseId,
      userId,
    ]
  );

  return getUserSurpriseById(userId, surpriseId);
}

export async function updateSurpriseSection(
  userId: string,
  surpriseId: string,
  sectionKey: SectionKey,
  input: {
    title?: string;
    content: Record<string, unknown>;
    isCompleted?: boolean;
  }
): Promise<SurpriseSection> {
  await getUserSurpriseById(userId, surpriseId);
  const db = getDb();

  const existingResult = await db.query<SectionRow>(
    `SELECT id, surprise_id, section_key, title, content, sort_order, is_completed, updated_at
     FROM surprise_sections
     WHERE surprise_id = $1 AND section_key = $2`,
    [surpriseId, sectionKey]
  );

  const existing = existingResult.rows[0];
  if (!existing) {
    throw new AppError(404, 'SECTION_NOT_FOUND', 'Surprise section not found.');
  }

  const nextTitle = input.title !== undefined ? input.title.trim() : existing.title;
  const nextCompleted =
    input.isCompleted !== undefined ? input.isCompleted : existing.is_completed;

  const updated = await db.query<SectionRow>(
    `UPDATE surprise_sections
     SET title = $1,
         content = $2::jsonb,
         is_completed = $3,
         updated_at = NOW()
     WHERE id = $4
     RETURNING id, surprise_id, section_key, title, content, sort_order, is_completed, updated_at`,
    [nextTitle, JSON.stringify(input.content), nextCompleted, existing.id]
  );

  await db.query('UPDATE surprises SET updated_at = NOW() WHERE id = $1', [surpriseId]);
  return mapSectionRow(updated.rows[0]);
}

export async function deleteUserSurprise(userId: string, surpriseId: string): Promise<void> {
  assertValidUuid(surpriseId);
  const db = getDb();

  const result = await db.query<{ id: string }>(
    'DELETE FROM surprises WHERE id = $1 AND user_id = $2 RETURNING id',
    [surpriseId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError(404, 'SURPRISE_NOT_FOUND', 'Surprise not found.');
  }
}

export async function getOwnerSurprisePreview(
  userId: string,
  surpriseId: string
): Promise<RecipientSurpriseView> {
  const detail = await getUserSurpriseById(userId, surpriseId);
  return {
    slug: detail.slug,
    title: detail.title,
    recipientName: detail.recipientName,
    relationship: detail.relationship,
    customRelationship: detail.customRelationship,
    occasion: detail.occasion,
    customOccasion: detail.customOccasion,
    language: detail.language,
    surpriseDate: detail.surpriseDate,
    birthdayDate: detail.birthdayDate,
    personalIntro: detail.personalIntro,
    finalMessage: detail.finalMessage,
    themePreset: detail.themePreset,
    isPreview: true,
    sections: detail.sections.map((sec) => ({
      sectionKey: sec.sectionKey,
      title: sec.title,
      content: sec.content,
      sortOrder: sec.sortOrder,
      isCompleted: sec.isCompleted,
    })),
  };
}

export async function getPublishedSurpriseBySlug(
  slug: string
): Promise<RecipientSurpriseView> {
  const db = getDb();
  const result = await db.query<SurpriseRow>(
    `SELECT id, user_id, slug, title, recipient_name, relationship, custom_relationship,
            occasion, custom_occasion, language, birthday_date, personal_intro, final_message,
            status, theme_preset, created_at, updated_at
     FROM surprises
     WHERE slug = $1 AND status = 'published'`,
    [slug]
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(
      404,
      'SURPRISE_NOT_AVAILABLE',
      'This surprise could not be found or is not published yet.'
    );
  }

  const sectionsResult = await db.query<SectionRow>(
    `SELECT id, surprise_id, section_key, title, content, sort_order, is_completed, updated_at
     FROM surprise_sections
     WHERE surprise_id = $1
     ORDER BY sort_order ASC`,
    [row.id]
  );

  const normalizedDate = normalizeOptionalDate(row.birthday_date);
  return {
    slug: row.slug,
    title: row.title,
    recipientName: row.recipient_name,
    relationship: row.relationship,
    customRelationship: row.custom_relationship ?? null,
    occasion: row.occasion ?? 'Birthday',
    customOccasion: row.custom_occasion ?? null,
    language: row.language ?? 'en',
    surpriseDate: normalizedDate,
    birthdayDate: normalizedDate ?? '',
    personalIntro: row.personal_intro,
    finalMessage: row.final_message ?? null,
    themePreset: resolveEffectiveTheme(row.theme_preset, row.relationship),
    isPreview: false,
    sections: sectionsResult.rows.map((sec) => ({
      sectionKey: sec.section_key,
      title: sec.title,
      content: sec.content ?? {},
      sortOrder: Number(sec.sort_order),
      isCompleted: Boolean(sec.is_completed),
    })),
  };
}
