import type { CSSProperties } from 'react';
import {
  THEME_KEYS,
  type Relationship,
  type SurpriseLanguage,
  type ThemeKey,
} from '../types/api';

export type BackgroundAnimationType =
  | 'stars-doodles'
  | 'floating-hearts'
  | 'floating-petals'
  | 'glow-stars';

export interface SurpriseThemeConfig {
  key: ThemeKey;
  name: string;
  nameHi: string;
  recommendedFor: string;
  tagline: string;
  taglineHi: string;
  animationType: BackgroundAnimationType;
  swatches: [string, string, string];
  vars: Record<string, string>;
}

export const SURPRISE_THEMES: Record<ThemeKey, SurpriseThemeConfig> = {
  'sunshine-yellow': {
    key: 'sunshine-yellow',
    name: 'Sunshine Yellow',
    nameHi: 'सुनहरी दोस्ती (Sunshine Yellow)',
    recommendedFor: 'Best Friends / Friends',
    tagline: 'Playful sunshine yellow, warm cream, golden sparkles & scrapbook stars.',
    taglineHi: 'चमकता पीला रंग, सितारे और दोस्ती वाली स्क्रैपबुक यादें।',
    animationType: 'stars-doodles',
    swatches: ['#F6B900', '#FFE885', '#FFFDF2'],
    vars: {
      '--theme-bg': '#FFFDF2',
      '--theme-bg-alt': '#FFF5C4',
      '--theme-surface': '#FFFFFF',
      '--theme-surface-tinted': '#FFF8D6',
      '--theme-primary': '#D47B00',
      '--theme-primary-hover': '#B76800',
      '--theme-secondary': '#F5B700',
      '--theme-accent': '#6F4EE8',
      '--theme-text': '#2B210B',
      '--theme-text-muted': '#6B5930',
      '--theme-border': 'rgba(212, 123, 0, 0.22)',
      '--theme-btn-text': '#2B210B',
      '--theme-btn-bg': 'linear-gradient(135deg, #FFD84D, #F4AE1A)',
      '--bg-cream': '#FFFDF2',
      '--bg-cream-warm': '#FFF5C4',
      '--surface-tint-pink': '#FFF4CC',
      '--surface-tint-lavender': '#FAF4FF',
      '--surface-tint-butter': '#FFF1A6',
      '--pastel-pink': '#FFE299',
      '--pastel-lavender': '#EFE4FF',
      '--pastel-butter': '#FFF099',
      '--pastel-peach': '#FFE5BA',
      '--accent-pink': '#D47B00',
      '--accent-pink-hover': '#B76800',
      '--accent-lavender': '#6F4EE8',
      '--accent-butter': '#E09A00',
      '--ink-primary': '#2B210B',
      '--ink-secondary': '#594822',
      '--ink-muted': '#7D6A40',
      '--border-soft': 'rgba(183, 104, 0, 0.18)',
      '--shadow-card': '0 14px 34px rgba(173, 118, 0, 0.11)',
      '--shadow-button': '0 8px 22px rgba(244, 174, 26, 0.34)',
    },
  },
  'romantic-red': {
    key: 'romantic-red',
    name: 'Romantic Red',
    nameHi: 'रोमांटिक रेड (Romantic Red)',
    recommendedFor: 'Partner / Romantic',
    tagline: 'Deep crimson rose, blush pink, warm ivory & gentle floating hearts.',
    taglineHi: 'गहरा लाल और गुलाबी रंग, प्यार और तैरते दिलों का जादू।',
    animationType: 'floating-hearts',
    swatches: ['#C03955', '#FAD2DC', '#FFF5F7'],
    vars: {
      '--theme-bg': '#FFF5F7',
      '--theme-bg-alt': '#FFE3EB',
      '--theme-surface': '#FFFFFF',
      '--theme-surface-tinted': '#FFEAF0',
      '--theme-primary': '#C03955',
      '--theme-primary-hover': '#A32B44',
      '--theme-secondary': '#E86B89',
      '--theme-accent': '#9E3352',
      '--theme-text': '#32131E',
      '--theme-text-muted': '#734555',
      '--theme-border': 'rgba(192, 57, 85, 0.2)',
      '--theme-btn-text': '#FFFFFF',
      '--theme-btn-bg': 'linear-gradient(135deg, #D14361, #B02B48)',
      '--bg-cream': '#FFF5F7',
      '--bg-cream-warm': '#FFE6ED',
      '--surface-tint-pink': '#FFE8EE',
      '--surface-tint-lavender': '#FDECF2',
      '--surface-tint-butter': '#FFF1F3',
      '--pastel-pink': '#FFD0DC',
      '--pastel-lavender': '#F6D7E5',
      '--pastel-butter': '#FFE3E8',
      '--pastel-peach': '#FFD8DF',
      '--accent-pink': '#C03955',
      '--accent-pink-hover': '#A32B44',
      '--accent-lavender': '#A63A5B',
      '--accent-butter': '#D96B84',
      '--ink-primary': '#32131E',
      '--ink-secondary': '#633545',
      '--ink-muted': '#875768',
      '--border-soft': 'rgba(192, 57, 85, 0.16)',
      '--shadow-card': '0 14px 36px rgba(176, 43, 72, 0.1)',
      '--shadow-button': '0 8px 22px rgba(192, 57, 85, 0.28)',
    },
  },
  'warm-family': {
    key: 'warm-family',
    name: 'Warm Family',
    nameHi: 'अपनापन और प्यार (Warm Family)',
    recommendedFor: 'Parents',
    tagline: 'Warm peach, soft beige cream, terracotta warmth & floating petals.',
    taglineHi: 'गर्मजोशी से भरा पीच, क्रीम रंग और तैरती पंखुड़ियाँ।',
    animationType: 'floating-petals',
    swatches: ['#B85D3B', '#F8D4BA', '#FFF8F1'],
    vars: {
      '--theme-bg': '#FFF8F1',
      '--theme-bg-alt': '#FBE7D5',
      '--theme-surface': '#FFFFFF',
      '--theme-surface-tinted': '#FDF0E4',
      '--theme-primary': '#B85D3B',
      '--theme-primary-hover': '#9C4B2D',
      '--theme-secondary': '#D88D68',
      '--theme-accent': '#7B523E',
      '--theme-text': '#2F1F16',
      '--theme-text-muted': '#705344',
      '--theme-border': 'rgba(184, 93, 59, 0.2)',
      '--theme-btn-text': '#FFFFFF',
      '--theme-btn-bg': 'linear-gradient(135deg, #C86D4A, #A64F30)',
      '--bg-cream': '#FFF8F1',
      '--bg-cream-warm': '#FBE7D5',
      '--surface-tint-pink': '#FBE9DC',
      '--surface-tint-lavender': '#F7ECE4',
      '--surface-tint-butter': '#FDF1DF',
      '--pastel-pink': '#FAD6C0',
      '--pastel-lavender': '#EEDCCF',
      '--pastel-butter': '#FCE4C8',
      '--pastel-peach': '#F9D1B6',
      '--accent-pink': '#B85D3B',
      '--accent-pink-hover': '#9C4B2D',
      '--accent-lavender': '#855A44',
      '--accent-butter': '#C9834B',
      '--ink-primary': '#2F1F16',
      '--ink-secondary': '#614638',
      '--ink-muted': '#846859',
      '--border-soft': 'rgba(156, 75, 45, 0.16)',
      '--shadow-card': '0 14px 34px rgba(138, 72, 42, 0.1)',
      '--shadow-button': '0 8px 22px rgba(184, 93, 59, 0.26)',
    },
  },
  togetherness: {
    key: 'togetherness',
    name: 'Togetherness',
    nameHi: 'परिवार का साथ (Togetherness)',
    recommendedFor: 'Family / Siblings',
    tagline: 'Soft lavender, pastel lilac, warm white, muted purple & glowing stars.',
    taglineHi: 'सॉफ्ट लैवेंडर, बैंगनी और जगमगाते सितारों की यादें।',
    animationType: 'glow-stars',
    swatches: ['#8B6C9E', '#E3D5F5', '#FAF7FF'],
    vars: {
      '--theme-bg': '#FAF7FF',
      '--theme-bg-alt': '#EFE6FC',
      '--theme-surface': '#FFFFFF',
      '--theme-surface-tinted': '#F3ECFD',
      '--theme-primary': '#7B58A8',
      '--theme-primary-hover': '#63438E',
      '--theme-secondary': '#B191DC',
      '--theme-accent': '#5D4A7A',
      '--theme-text': '#251B36',
      '--theme-text-muted': '#605178',
      '--theme-border': 'rgba(123, 88, 168, 0.2)',
      '--theme-btn-text': '#FFFFFF',
      '--theme-btn-bg': 'linear-gradient(135deg, #8B6C9E, #6F4E96)',
      '--bg-cream': '#FAF7FF',
      '--bg-cream-warm': '#EFE6FC',
      '--surface-tint-pink': '#F4ECFC',
      '--surface-tint-lavender': '#EFE6FA',
      '--surface-tint-butter': '#FAF2FF',
      '--pastel-pink': '#E8D8F8',
      '--pastel-lavender': '#DFCEF7',
      '--pastel-butter': '#EFE3FA',
      '--pastel-peach': '#F0DFF7',
      '--accent-pink': '#7B58A8',
      '--accent-pink-hover': '#63438E',
      '--accent-lavender': '#6D4C9E',
      '--accent-butter': '#9F7EC4',
      '--ink-primary': '#251B36',
      '--ink-secondary': '#53436D',
      '--ink-muted': '#796993',
      '--border-soft': 'rgba(123, 88, 168, 0.16)',
      '--shadow-card': '0 14px 36px rgba(105, 72, 148, 0.1)',
      '--shadow-button': '0 8px 22px rgba(123, 88, 168, 0.26)',
    },
  },
};

export function getDefaultThemeForRelationship(relationship: Relationship): ThemeKey {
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

export function resolveSurpriseTheme(
  themePreset: string | null | undefined,
  relationship: Relationship
): SurpriseThemeConfig {
  if (themePreset && (THEME_KEYS as readonly string[]).includes(themePreset)) {
    return SURPRISE_THEMES[themePreset as ThemeKey];
  }
  return SURPRISE_THEMES[getDefaultThemeForRelationship(relationship)];
}

export function themeToCssStyle(theme: SurpriseThemeConfig): CSSProperties {
  return theme.vars as unknown as CSSProperties;
}

const RELATIONSHIP_LABELS_HI: Record<Relationship, string> = {
  'Best Friend': 'बेस्ट फ्रेंड',
  Partner: 'जीवनसाथी / पार्टनर',
  Parent: 'माता-पिता',
  Family: 'परिवार',
  Sibling: 'भाई-बहन',
  Custom: 'ख़ास रिश्ता',
  Other: 'ख़ास रिश्ता',
};

export function formatRelationshipLabel(
  relationship: Relationship,
  customRelationship?: string | null,
  language: SurpriseLanguage = 'en'
): string {
  if ((relationship === 'Custom' || relationship === 'Other') && customRelationship?.trim()) {
    return customRelationship.trim();
  }
  if (language === 'hi') {
    return RELATIONSHIP_LABELS_HI[relationship] ?? relationship;
  }
  return relationship;
}
