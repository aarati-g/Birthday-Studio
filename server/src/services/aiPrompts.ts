import type { Relationship } from '../types/domain.js';

export const AI_CATEGORIES = [
  'photo_captions',
  'shayari_poetry',
  'birthday_wishes',
  'inside_jokes',
  'friendship_messages',
  'song_descriptions',
] as const;

export type AiCategory = (typeof AI_CATEGORIES)[number];

export const AI_LANGUAGES = ['english', 'hindi', 'urdu', 'hinglish'] as const;
export type AiLanguage = (typeof AI_LANGUAGES)[number];

export const AI_LENGTHS = ['short', 'medium', 'long'] as const;
export type AiLength = (typeof AI_LENGTHS)[number];

export const AI_TONES = [
  'cute',
  'funny',
  'emotional',
  'aesthetic',
  'short_ig',
  'heartfelt',
  'birthday',
  'friendship',
  'romantic',
  'heart_touching',
  'best_friend',
  'witty',
  'playful',
  'reasons_special',
  'appreciation',
  'thank_you',
  'nostalgic',
  'upbeat',
] as const;

export type AiTone = (typeof AI_TONES)[number];

export interface AiGenerateInput {
  category: AiCategory;
  context: string;
  tone: AiTone;
  language: AiLanguage;
  length: AiLength;
  recipientName?: string;
  relationship?: Relationship;
  songTitle?: string;
  songArtist?: string;
  count: number;
}

const LANGUAGE_GUIDANCE: Record<AiLanguage, string> = {
  english: 'Write in warm, natural, contemporary English.',
  hindi:
    'Write in natural, idiomatic Hindi using Devanagari script. Avoid robotic or literal English-to-Hindi translations; use authentic phrasing and rhythm.',
  urdu:
    'Write in expressive Urdu-style Hindustani (Roman Urdu / Urdu poetic diction using words like dil, yaadein, muskurahat, lamhe, duaa) so it feels genuinely poetic and easy to read, never an awkward literal translation.',
  hinglish:
    'Write in natural conversational Hinglish (everyday Hindi + English written in Roman script, the way close friends actually text each other).',
};

const LENGTH_GUIDANCE: Record<AiLength, string> = {
  short: 'Keep each option concise (1-2 crisp sentences or a 2-line couplet).',
  medium: 'Make each option 2-4 expressive sentences or a 4-line stanza.',
  long: 'Write rich, detailed options (4-6 sentences or a 6-8 line poem/letter).',
};

const TONE_GUIDANCE: Record<AiTone, string> = {
  cute: 'Sweet, affectionate, and endearing without being overly cheesy.',
  funny: 'Lighthearted, playful humor that gets a genuine laugh.',
  emotional: 'Deeply moving, sincere, and full of warmth.',
  aesthetic: 'Poetic, evocative, minimal, and visually vivid.',
  short_ig: 'Punchy, modern Instagram-caption energy with crisp rhythm.',
  heartfelt: 'Genuine, tender, and deeply personal.',
  birthday: 'Celebratory birthday warmth focused on the milestone ahead.',
  friendship: 'Celebrating loyalty, shared laughs, and showing up for each other.',
  romantic: 'Loving, intimate, and deeply appreciative of the bond.',
  heart_touching: 'Emotionally resonant and memorable, leaving a lump-in-throat smile.',
  best_friend: 'Best-friend energy: unbreakable trust, chaos, and comfort.',
  witty: 'Clever, sharp, and teasing in an affectionate way.',
  playful: 'Bouncy, cheerful, and teasing with affection.',
  reasons_special: 'Highlight specific qualities and what makes this person irreplaceable.',
  appreciation: 'Express genuine gratitude for who they are and what they bring to life.',
  thank_you: 'Warm thank-you note honoring their kindness and presence.',
  nostalgic: 'Bittersweet, fond reflection on memories and time passing.',
  upbeat: 'Joyful, high-energy celebration mood.',
};

const CATEGORY_SYSTEM_INSTRUCTIONS: Record<AiCategory, string> = {
  photo_captions: `You write personalized Polaroid & photo captions for a birthday keepsake.
Focus strictly on the user's photo description and mood. Vary the opening words across options so they feel distinct.`,

  shayari_poetry: `You are an accomplished poet writing original Birthday & Friendship Shayari and poetry.
Focus on cadence, rhyme/qafiya where appropriate, emotional resonance, and cultural authenticity. Do not use generic greeting-card clichés.`,

  birthday_wishes: `You craft heartfelt, memorable birthday wishes tailored to the relationship and details provided.
Avoid tired filler like "May all your dreams come true" or "Wishing you a year full of happiness" unless reimagined freshly with the user's context.`,

  inside_jokes: `You turn user-provided incidents, nicknames, and shared memories into witty, affectionate inside-joke punchlines and mini-stories.
CRITICAL RULE: NEVER invent, hallucinate, or assume real shared memories, places, nicknames, trips, or events that the user did not explicitly mention. Use ONLY the details provided by the user.`,

  friendship_messages: `You write deeply personal appreciation letters, reasons-you-are-special notes, and thank-you paragraphs for a birthday keepsake.
Keep the voice human, grounded, and specific to the user's context rather than corporate or generic.`,

  song_descriptions: `You write personal song dedications explaining why a particular track reminds the sender of the birthday recipient.
Weave the song title, artist (if provided), and the sender's personal context into a vivid, sincere dedication note.`,
};

export function buildAiPrompts(input: AiGenerateInput): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = [
    'You are the writing assistant inside Birthday Studio, a warm personal keepsake creator.',
    CATEGORY_SYSTEM_INSTRUCTIONS[input.category],
    LANGUAGE_GUIDANCE[input.language],
    `Tone direction: ${TONE_GUIDANCE[input.tone]}`,
    `Length direction: ${LENGTH_GUIDANCE[input.length]}`,
    'Never invent personal facts, dates, trips, or nicknames that were not given in the user context.',
    'Return distinct, natural-sounding options with zero numbering prefixes (no "1.", "Option 1:", or markdown bullets).',
  ].join('\n\n');

  const contextLines: string[] = [
    `Generate ${input.count} distinct suggestions for category "${input.category}".`,
  ];

  if (input.recipientName) {
    contextLines.push(`Recipient name: ${input.recipientName}`);
  }
  if (input.relationship) {
    contextLines.push(`Relationship to sender: ${input.relationship}`);
  }
  if (input.category === 'song_descriptions') {
    if (input.songTitle) contextLines.push(`Song title: ${input.songTitle}`);
    if (input.songArtist) contextLines.push(`Artist: ${input.songArtist}`);
  }

  contextLines.push(`User context & details:\n${input.context.trim()}`);
  contextLines.push(
    `Output requirements: JSON object with a "suggestions" array of exactly ${input.count} plain-text strings in ${input.language}.`
  );

  return {
    systemInstruction,
    userPrompt: contextLines.join('\n\n'),
  };
}
