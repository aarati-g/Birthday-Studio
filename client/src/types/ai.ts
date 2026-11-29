import type { Relationship } from './api';

export type AiCategory =
  | 'photo_captions'
  | 'shayari_poetry'
  | 'birthday_wishes'
  | 'inside_jokes'
  | 'friendship_messages'
  | 'song_descriptions';

export type AiLanguage = 'english' | 'hindi' | 'urdu' | 'hinglish';

export type AiLength = 'short' | 'medium' | 'long';

export type AiTone =
  | 'cute'
  | 'funny'
  | 'emotional'
  | 'aesthetic'
  | 'short_ig'
  | 'heartfelt'
  | 'birthday'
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
  recipientName?: string;
  relationship?: Relationship;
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
