import { Check, Palette } from 'lucide-react';
import {
  THEME_KEYS,
  type Relationship,
  type SurpriseLanguage,
  type ThemeKey,
} from '../../types/api';
import {
  getDefaultThemeForRelationship,
  SURPRISE_THEMES,
} from '../../utils/themeConfig';
import styles from './ThemePicker.module.css';

interface ThemePickerProps {
  relationship: Relationship;
  selectedTheme: ThemeKey;
  language?: SurpriseLanguage;
  isManualOverride: boolean;
  onSelectTheme: (themeKey: ThemeKey) => void;
  onResetToSuggested?: () => void;
}

export function ThemePicker({
  relationship,
  selectedTheme,
  language = 'en',
  isManualOverride,
  onSelectTheme,
  onResetToSuggested,
}: ThemePickerProps) {
  const suggestedTheme = getDefaultThemeForRelationship(relationship);

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerRow}>
        <div className={styles.titleRow}>
          <Palette size={16} className={styles.icon} />
          <span className={styles.label}>Experience Theme</span>
        </div>
        {isManualOverride && selectedTheme !== suggestedTheme && onResetToSuggested && (
          <button
            type="button"
            className={styles.resetBtn}
            onClick={onResetToSuggested}
          >
            Match Relationship ({SURPRISE_THEMES[suggestedTheme].name})
          </button>
        )}
      </div>

      <p className={styles.hint}>
        Automatically tailored to your relationship — click any palette to customize it manually.
      </p>

      <div className={styles.grid} role="radiogroup" aria-label="Surprise visual theme">
        {THEME_KEYS.map((key) => {
          const theme = SURPRISE_THEMES[key];
          const isSelected = selectedTheme === key;
          const isSuggested = suggestedTheme === key;

          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`${styles.card} ${isSelected ? styles.cardSelected : ''}`}
              onClick={() => onSelectTheme(key)}
            >
              <div className={styles.topRow}>
                <div className={styles.swatches} aria-hidden="true">
                  {theme.swatches.map((hex, idx) => (
                    <span
                      key={idx}
                      className={styles.swatch}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                {isSelected && (
                  <span className={styles.checkBadge} aria-label="Selected theme">
                    <Check size={13} />
                  </span>
                )}
              </div>

              <div className={styles.meta}>
                <div className={styles.nameRow}>
                  <span className={styles.name}>
                    {language === 'hi' ? theme.nameHi : theme.name}
                  </span>
                  {isSuggested && <span className={styles.recPill}>Suggested</span>}
                </div>
                <span className={styles.forLabel}>{theme.recommendedFor}</span>
                <span className={styles.desc}>
                  {language === 'hi' ? theme.taglineHi : theme.tagline}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
