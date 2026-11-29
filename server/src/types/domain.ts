export const RELATIONSHIPS = [
  'Best Friend',
  'Partner',
  'Sibling',
  'Parent',
  'Other',
] as const;

export type Relationship = (typeof RELATIONSHIPS)[number];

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
  birthdayDate: string;
  personalIntro: string;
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
  birthdayDate: string;
  personalIntro: string;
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
    title: 'Captions & Memorable Moments',
    sortOrder: 2,
    content: { moments: [] },
  },
  {
    sectionKey: 'inside_jokes',
    title: 'Inside Jokes & Funny Incidents',
    sortOrder: 3,
    content: { jokes: [] },
  },
  {
    sectionKey: 'friendship_facts',
    title: 'Friendship Facts & Interactive Q&A',
    sortOrder: 4,
    content: { facts: [], questions: [] },
  },
  {
    sectionKey: 'dedicated_song',
    title: 'Dedicated Song & Music Link',
    sortOrder: 5,
    content: { songTitle: '', artist: '', musicUrl: '', dedicationNote: '' },
  },
  {
    sectionKey: 'secret_message',
    title: 'Final Secret Message',
    sortOrder: 6,
    content: { unlockPrompt: '', message: '', senderSignature: '' },
  },
];
