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

export type SurpriseStatus = 'draft' | 'published';

export type SectionKey =
  | 'photo_memories'
  | 'captions_moments'
  | 'inside_jokes'
  | 'friendship_facts'
  | 'dedicated_song'
  | 'secret_message';

export interface User {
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

export interface StorageStatus {
  configured: boolean;
  provider: 'unconfigured' | 'cloudinary' | 's3';
  allowedMimeTypes: string[];
  maxSizeBytes: number;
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

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: {
      fields?: Record<string, string>;
    };
  };
}
