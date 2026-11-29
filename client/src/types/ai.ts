import type { Occasion, Relationship } from './api';

export type AiCategory =
  | 'photo_captions'
  | 'shayari_poetry'
  | 'occasion_wishes'
  | 'birthday_wishes'
  | 'inside_jokes'
  | 'friendship_messages'
  | 'song_descriptions';

export type AiLanguage = 'english' | 'hindi' | 'urdu' | 'hinglish';

export type AiLength = 'short' | 'medium' | 'long';

export type AiEmojiLevel = 'none' | 'subtle' | 'expressive';

export type AiTone =
  | 'cute'
  | 'funny'
  | 'emotional'
  | 'aesthetic'
  | 'short_ig'
  | 'heartfelt'
  | 'birthday'
  | 'celebration'
  | 'friendship'
  | 'romantic'
  | 'heart_touching'
  | 'best_friend'
  | 'witty'
  | 'playful'
  | 'reasons_special'
  | 'appreciation'
  | 'thank_you'
  | 'nostalgic'
  | 'upbeat';

export interface AiGenerateRequest {
  category: AiCategory;
  context: string;
  tone: AiTone;
  language: AiLanguage;
  length: AiLength;
  emojiLevel?: AiEmojiLevel;
  recipientName?: string;
  relationship?: Relationship;
  customRelationship?: string | null;
  occasion?: Occasion;
  customOccasion?: string | null;
  songTitle?: string;
  songArtist?: string;
  count?: number;
}

export interface AiGenerateResponse {
  category: AiCategory;
  language: AiLanguage;
  tone: AiTone;
  length: AiLength;
  model: string;
  suggestions: string[];
}
