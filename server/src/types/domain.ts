export const RELATIONSHIPS = [
  'Best Friend',
  'Partner',
  'Parent',
  'Family',
  'Sibling',
  'Custom',
  'Other',
] as const;

export type Relationship = (typeof RELATIONSHIPS)[number];

export const OCCASIONS = [
  'Just Because',
  'Birthday',
  'Anniversary',
  'Thank You',
  'Friendship',
  'Appreciation',
  'Congratulations',
  'Proposal',
  'Family Love',
  'Special Memories',
  'Festival',
  'Custom Occasion',
] as const;

export type Occasion = (typeof OCCASIONS)[number];

export const SURPRISE_LANGUAGES = ['en', 'hi'] as const;
export type SurpriseLanguage = (typeof SURPRISE_LANGUAGES)[number];

export const THEME_KEYS = [
  'sunshine-yellow',
  'romantic-red',
  'warm-family',
  'togetherness',
] as const;

export type ThemeKey = (typeof THEME_KEYS)[number];

export function resolveDefaultThemeForRelationship(relationship: Relationship): ThemeKey {
  switch (relationship) {
    case 'Best Friend':
      return 'sunshine-yellow';
    case 'Partner':
      return 'romantic-red';
    case 'Parent':
      return 'warm-family';
    case 'Family':
    case 'Sibling':
    case 'Custom':
    case 'Other':
    default:
      return 'togetherness';
  }
}

export function resolveEffectiveTheme(
  themePreset: string | null | undefined,
  relationship: Relationship
): ThemeKey {
  if (themePreset && (THEME_KEYS as readonly string[]).includes(themePreset)) {
    return themePreset as ThemeKey;
  }
  return resolveDefaultThemeForRelationship(relationship);
}

export const SURPRISE_STATUSES = ['draft', 'published'] as const;
export type SurpriseStatus = (typeof SURPRISE_STATUSES)[number];

export const SECTION_KEYS = [
  'photo_memories',
  'captions_moments',
  'inside_jokes',
  'friendship_facts',
  'dedicated_song',
  'secret_message',
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface SurpriseSection {
  id: string;
  surpriseId: string;
  sectionKey: SectionKey;
  title: string;
  content: Record<string, unknown>;
  sortOrder: number;
  isCompleted: boolean;
  updatedAt: string;
}

export interface SurpriseSummary {
  id: string;
  slug: string;
  title: string;
  recipientName: string;
  relationship: Relationship;
  customRelationship: string | null;
  occasion: Occasion;
  customOccasion: string | null;
  language: SurpriseLanguage;
  surpriseDate: string | null;
  birthdayDate: string;
  personalIntro: string;
  finalMessage: string | null;
  status: SurpriseStatus;
  themePreset: string;
  completedSections: number;
  totalSections: number;
  createdAt: string;
  updatedAt: string;
}

export interface SurpriseDetail extends SurpriseSummary {
  sections: SurpriseSection[];
}

export interface RecipientSurpriseView {
  slug: string;
  title: string;
  recipientName: string;
  relationship: Relationship;
  customRelationship: string | null;
  occasion: Occasion;
  customOccasion: string | null;
  language: SurpriseLanguage;
  surpriseDate: string | null;
  birthdayDate: string;
  personalIntro: string;
  finalMessage: string | null;
  themePreset: string;
  isPreview: boolean;
  sections: Array<{
    sectionKey: SectionKey;
    title: string;
    content: Record<string, unknown>;
    sortOrder: number;
    isCompleted: boolean;
  }>;
}

export const DEFAULT_SECTION_DEFINITIONS: ReadonlyArray<{
  sectionKey: SectionKey;
  title: string;
  sortOrder: number;
  content: Record<string, unknown>;
}> = [
  {
    sectionKey: 'photo_memories',
    title: 'Photo Memories',
    sortOrder: 1,
    content: { introNote: '', photos: [] },
  },
  {
    sectionKey: 'captions_moments',
    title: 'Timeline & Special Moments',
    sortOrder: 2,
    content: { moments: [] },
  },
  {
    sectionKey: 'inside_jokes',
    title: 'Inside Jokes & Funny Moments',
    sortOrder: 3,
    content: { jokes: [] },
  },
  {
    sectionKey: 'friendship_facts',
    title: 'Shared Facts & Interactive Quiz',
    sortOrder: 4,
    content: { facts: [], questions: [] },
  },
  {
    sectionKey: 'dedicated_song',
    title: 'Dedicated Song & Music Player',
    sortOrder: 5,
    content: {
      songTitle: '',
      artist: '',
      musicProvider: 'spotify',
      musicUrl: '',
      coverUrl: '',
      dedicationNote: '',
    },
  },
  {
    sectionKey: 'secret_message',
    title: 'Final Secret Letter',
    sortOrder: 6,
    content: { unlockPrompt: '', message: '', senderSignature: '' },
  },
];
