import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { ApiClientError } from '../../services/apiClient';
import * as aiApi from '../../services/aiApi';
import type {
  AiCategory,
  AiEmojiLevel,
  AiLanguage,
  AiLength,
  AiTone,
} from '../../types/ai';
import type { Occasion, Relationship, SurpriseLanguage } from '../../types/api';
import { Button } from '../ui/Button';
import { SelectField, TextareaField } from '../ui/FormFields';
import { ErrorBanner } from '../ui/StateFeedback';
import styles from './AiAssistantPanel.module.css';

interface OptionItem<T extends string> {
  value: T;
  label: string;
}

interface CategoryConfig {
  heading: string;
  contextLabel: string;
  contextPlaceholder: string;
  hint: string;
  tones: ReadonlyArray<OptionItem<AiTone>>;
  languages: ReadonlyArray<OptionItem<AiLanguage>>;
  showLanguageSelector: boolean;
}

const LANGUAGE_OPTIONS: ReadonlyArray<OptionItem<AiLanguage>> = [
  { value: 'english', label: 'English' },
  { value: 'hindi', label: 'Hindi (हिंदी)' },
  { value: 'urdu', label: 'Urdu-style Shayari' },
  { value: 'hinglish', label: 'Hinglish' },
];

const LENGTH_OPTIONS: ReadonlyArray<OptionItem<AiLength>> = [
  { value: 'short', label: 'Short' },
  { value: 'medium', label: 'Medium' },
  { value: 'long', label: 'Long' },
];

const EMOJI_OPTIONS: ReadonlyArray<OptionItem<AiEmojiLevel>> = [
  { value: 'subtle', label: 'Subtle emojis (Default)' },
  { value: 'expressive', label: 'Expressive emojis' },
  { value: 'none', label: 'No emojis' },
];

const CATEGORY_CONFIG: Record<AiCategory, CategoryConfig> = {
  photo_captions: {
    heading: 'AI Photo & Moment Captions',
    contextLabel: 'Describe the photo or moment',
    contextPlaceholder:
      'e.g. Sunset Polaroid from our road trip when we got lost looking for tacos...',
    hint: 'AI crafts Polaroid-ready captions based purely on your description.',
    tones: [
      { value: 'cute', label: 'Cute' },
      { value: 'funny', label: 'Funny' },
      { value: 'emotional', label: 'Emotional' },
      { value: 'aesthetic', label: 'Aesthetic' },
      { value: 'short_ig', label: 'Short Instagram-style' },
    ],
    languages: LANGUAGE_OPTIONS,
    showLanguageSelector: true,
  },
  shayari_poetry: {
    heading: 'AI Shayari & Poetry',
    contextLabel: 'Share the feeling, theme, or memory for the poem',
    contextPlaceholder:
      'e.g. Celebrating years of friendship, how they always show up during tough days...',
    hint: 'Produces natural Hindi, Urdu-style Shayari, Hinglish, or English verse.',
    tones: [
      { value: 'emotional', label: 'Emotional & Heartfelt' },
      { value: 'celebration', label: 'Celebration Shayari' },
      { value: 'birthday', label: 'Birthday Shayari' },
      { value: 'friendship', label: 'Friendship Shayari' },
      { value: 'romantic', label: 'Romantic' },
      { value: 'heartfelt', label: 'Warm & Tender' },
    ],
    languages: LANGUAGE_OPTIONS,
    showLanguageSelector: true,
  },
  occasion_wishes: {
    heading: 'AI Wishes & Personal Notes',
    contextLabel: 'What would you like to say or celebrate?',
    contextPlaceholder:
      'e.g. Thanking Mom for always supporting me, or celebrating a milestone...',
    hint: 'Adapts naturally to your selected occasion — or "Just Because".',
    tones: [
      { value: 'heart_touching', label: 'Heart-touching' },
      { value: 'appreciation', label: 'Appreciation' },
      { value: 'thank_you', label: 'Thank You' },
      { value: 'celebration', label: 'Celebration' },
      { value: 'funny', label: 'Funny' },
      { value: 'best_friend', label: 'Best Friend' },
      { value: 'romantic', label: 'Romantic' },
    ],
    languages: LANGUAGE_OPTIONS,
    showLanguageSelector: true,
  },
  birthday_wishes: {
    heading: 'AI Birthday Wishes',
    contextLabel: 'What makes this birthday special for them?',
    contextPlaceholder:
      'e.g. Turning 25, starting a new job, always making everyone laugh...',
    hint: 'Craft personal wishes tailored to your relationship.',
    tones: [
      { value: 'heart_touching', label: 'Heart-touching' },
      { value: 'funny', label: 'Funny' },
      { value: 'best_friend', label: 'Best Friend' },
      { value: 'romantic', label: 'Romantic' },
    ],
    languages: LANGUAGE_OPTIONS,
    showLanguageSelector: true,
  },
  inside_jokes: {
    heading: 'AI Inside Joke Writer',
    contextLabel: 'Share the real incident, nickname, or memory',
    contextPlaceholder:
      'e.g. Nickname: Captain GPS. Incident: Took 3 wrong turns to a cafe 5 minutes away...',
    hint: 'Uses only the incidents, nicknames, and details you enter — never invents fake memories.',
    tones: [
      { value: 'witty', label: 'Witty' },
      { value: 'funny', label: 'Chaotic Funny' },
      { value: 'playful', label: 'Playful Tease' },
    ],
    languages: LANGUAGE_OPTIONS,
    showLanguageSelector: true,
  },
  friendship_messages: {
    heading: 'AI Friendship & Appreciation Letters',
    contextLabel: 'Share qualities, moments, or why you appreciate them',
    contextPlaceholder:
      'e.g. Always listens at 2 AM, celebrates my small wins, brings snacks to every study session...',
    hint: 'Generate heartfelt appreciation notes, reasons they matter, or secret letter drafts.',
    tones: [
      { value: 'reasons_special', label: 'Reasons Why Special' },
      { value: 'appreciation', label: 'Appreciation Message' },
      { value: 'emotional', label: 'Emotional Letter' },
      { value: 'thank_you', label: 'Thank-You Message' },
    ],
    languages: LANGUAGE_OPTIONS,
    showLanguageSelector: true,
  },
  song_descriptions: {
    heading: 'AI Song Dedication Note',
    contextLabel: 'Why does this song remind you of them?',
    contextPlaceholder:
      'e.g. Played on repeat during our summer drive to the coast, windows down...',
    hint: 'Weaves the track details and your memory into a warm dedication.',
    tones: [
      { value: 'nostalgic', label: 'Nostalgic' },
      { value: 'emotional', label: 'Emotional' },
      { value: 'upbeat', label: 'Upbeat & Joyful' },
      { value: 'romantic', label: 'Romantic' },
    ],
    languages: LANGUAGE_OPTIONS,
    showLanguageSelector: true,
  },
};

export interface AiAssistantPanelProps {
  categories: ReadonlyArray<AiCategory>;
  defaultCategory?: AiCategory;
  recipientName?: string;
  relationship?: Relationship;
  customRelationship?: string | null;
  occasion?: Occasion;
  customOccasion?: string | null;
  defaultLanguage?: SurpriseLanguage;
  songTitle?: string;
  songArtist?: string;
  defaultContext?: string;
  insertLabel?: string;
  defaultOpen?: boolean;
  onInsert: (text: string, meta: { category: AiCategory }) => void;
}

export function AiAssistantPanel({
  categories,
  defaultCategory,
  recipientName,
  relationship,
  customRelationship,
  occasion,
  customOccasion,
  defaultLanguage = 'en',
  songTitle,
  songArtist,
  defaultContext = '',
  insertLabel = 'Insert into Editor',
  defaultOpen = false,
  onInsert,
}: AiAssistantPanelProps) {
  const initialCategory = defaultCategory ?? categories[0];
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [category, setCategory] = useState<AiCategory>(initialCategory);
  const config = CATEGORY_CONFIG[category];

  const [tone, setTone] = useState<AiTone>(config.tones[0].value);
  const [language, setLanguage] = useState<AiLanguage>(
    defaultLanguage === 'hi' ? 'hindi' : 'english'
  );
  const [length, setLength] = useState<AiLength>('medium');
  const [emojiLevel, setEmojiLevel] = useState<AiEmojiLevel>('subtle');
  const [context, setContext] = useState(defaultContext);

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [insertedIndex, setInsertedIndex] = useState<number | null>(null);

  useEffect(() => {
    setLanguage(defaultLanguage === 'hi' ? 'hindi' : 'english');
  }, [defaultLanguage]);

  useEffect(() => {
    const nextConfig = CATEGORY_CONFIG[category];
    if (!nextConfig.tones.some((t) => t.value === tone)) {
      setTone(nextConfig.tones[0].value);
    }
  }, [category, tone]);

  async function runGeneration() {
    setError('');
    const trimmed = context.trim();
    if (trimmed.length < 3) {
      setError('Please enter a short description or context first so AI can personalize it.');
      return;
    }
    if (category === 'inside_jokes' && trimmed.length < 8) {
      setError(
        'Please share a specific memory, nickname, or funny incident (at least 8 characters).'
      );
      return;
    }

    setIsGenerating(true);
    setInsertedIndex(null);
    try {
      const response = await aiApi.generateAiSuggestions({
        category,
        context: trimmed,
        tone,
        language,
        length,
        emojiLevel,
        recipientName,
        relationship,
        customRelationship,
        occasion,
        customOccasion,
        songTitle,
        songArtist,
        count: 3,
      });
      setSuggestions(response.suggestions);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Could not generate suggestions right now. Please try again.');
      }
    } finally {
      setIsGenerating(false);
    }
  }

  function handleSuggestionEdit(index: number, nextValue: string) {
    setSuggestions((prev) => prev.map((item, idx) => (idx === index ? nextValue : item)));
  }

  async function handleCopy(index: number) {
    const text = suggestions[index] ?? '';
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      window.setTimeout(() => {
        setCopiedIndex((curr) => (curr === index ? null : curr));
      }, 1800);
    } catch {
      setError('Clipboard access was unavailable — you can copy directly from the text box.');
    }
  }

  function handleInsert(index: number) {
    const text = (suggestions[index] ?? '').trim();
    if (!text) return;
    onInsert(text, { category });
    setInsertedIndex(index);
    window.setTimeout(() => {
      setInsertedIndex((curr) => (curr === index ? null : curr));
    }, 1800);
  }

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.toggleHeader}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        <span className={styles.toggleLeft}>
          <span className={styles.sparkIcon} aria-hidden="true">
            <Wand2 size={16} />
          </span>
          <span className={styles.toggleTextGroup}>
            <span className={styles.toggleTitle}>{config.heading}</span>
            <span className={styles.toggleSubtitle}>
              Powered by Gemini — generate, edit &amp; insert in seconds
            </span>
          </span>
        </span>
        <span className={styles.toggleChevron}>
          {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </span>
      </button>

      {isOpen && (
        <div className={styles.body}>
          {categories.length > 1 && (
            <div className={styles.categoryTabs} role="tablist" aria-label="Writing style">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  className={`${styles.catTab} ${
                    category === cat ? styles.catTabActive : ''
                  }`}
                  onClick={() => {
                    setCategory(cat);
                    setError('');
                  }}
                >
                  {CATEGORY_CONFIG[cat].heading.replace(/^AI\s+/, '')}
                </button>
              ))}
            </div>
          )}

          <TextareaField
            id={`ai-context-${category}`}
            label={config.contextLabel}
            placeholder={config.contextPlaceholder}
            value={context}
            onChange={(e) => setContext(e.target.value)}
            hint={config.hint}
            maxLength={1200}
          />

          <div className={styles.controlsGrid}>
            <SelectField
              id={`ai-tone-${category}`}
              label="Tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as AiTone)}
              options={config.tones}
            />
            {config.showLanguageSelector && (
              <SelectField
                id={`ai-language-${category}`}
                label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AiLanguage)}
                options={config.languages}
              />
            )}
            <SelectField
              id={`ai-length-${category}`}
              label="Length"
              value={length}
              onChange={(e) => setLength(e.target.value as AiLength)}
              options={LENGTH_OPTIONS}
            />
            <SelectField
              id={`ai-emoji-${category}`}
              label="Emojis"
              value={emojiLevel}
              onChange={(e) => setEmojiLevel(e.target.value as AiEmojiLevel)}
              options={EMOJI_OPTIONS}
            />
          </div>

          <div className={styles.actionRow}>
            <Button
              variant="primary"
              size="md"
              isLoading={isGenerating}
              icon={<Sparkles size={16} />}
              onClick={runGeneration}
            >
              {suggestions.length > 0 ? 'Generate New Options' : 'Generate Suggestions'}
            </Button>
            {suggestions.length > 0 && (
              <Button
                variant="secondary"
                size="md"
                disabled={isGenerating}
                icon={<RefreshCw size={15} />}
                onClick={runGeneration}
              >
                Regenerate
              </Button>
            )}
          </div>

          {error && <ErrorBanner message={error} />}

          {isGenerating && (
            <div className={styles.loadingCard} role="status" aria-live="polite">
              <div className={styles.shimmerDots} aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <p>Crafting thoughtful options for {recipientName || 'your surprise'}...</p>
            </div>
          )}

          {!isGenerating && suggestions.length > 0 && (
            <div className={styles.resultsList}>
              <p className={styles.resultsHint}>
                Edit any suggestion below before inserting it into your surprise:
              </p>
              {suggestions.map((suggestion, idx) => (
                <div key={`${category}-${idx}`} className={styles.suggestionCard}>
                  <div className={styles.suggestionTop}>
                    <span className={styles.optionPill}>Option {idx + 1}</span>
                    <div className={styles.cardButtons}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopy(idx)}
                        icon={copiedIndex === idx ? <Check size={14} /> : <Copy size={14} />}
                      >
                        {copiedIndex === idx ? 'Copied' : 'Copy'}
                      </Button>
                      <Button
                        variant="butter"
                        size="sm"
                        onClick={() => handleInsert(idx)}
                        icon={insertedIndex === idx ? <Check size={14} /> : undefined}
                      >
                        {insertedIndex === idx ? 'Inserted ✓' : insertLabel}
                      </Button>
                    </div>
                  </div>
                  <textarea
                    className={styles.editableSuggestion}
                    aria-label={`Editable AI suggestion ${idx + 1}`}
                    value={suggestion}
                    onChange={(e) => handleSuggestionEdit(idx, e.target.value)}
                    rows={length === 'long' ? 5 : length === 'medium' ? 3 : 2}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
