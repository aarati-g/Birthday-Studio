import { Laugh, Sparkles } from 'lucide-react';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import type { SurpriseLanguage } from '../../types/api';
import type { InsideJokeItem } from '../../types/experience';
import { getExperienceStrings } from '../../utils/occasionCopy';
import { Badge } from '../ui/Badge';
import styles from './InsideJokesSection.module.css';

interface InsideJokesSectionProps {
  id: string;
  jokes: InsideJokeItem[];
  language?: SurpriseLanguage;
}

const STICKER_LABELS_EN = ['Only We Know', 'Legendary', 'Core Memory', 'Instant Laugh'];
const STICKER_LABELS_HI = ['सिर्फ़ हम जानते हैं', 'यादगार किस्सा', 'अनमोल पल', 'तुरंत हँसी'];

export function InsideJokesSection({ id, jokes, language = 'en' }: InsideJokesSectionProps) {
  const validJokes = jokes.filter((j) => j.punchline.trim() || j.backstory.trim());
  const { ref, isVisible } = useScrollReveal<HTMLElement>();
  const strings = getExperienceStrings(language);
  const stickers = language === 'hi' ? STICKER_LABELS_HI : STICKER_LABELS_EN;

  if (validJokes.length === 0) {
    return null;
  }

  return (
    <section
      id={id}
      ref={ref}
      className={`${styles.section} ${isVisible ? styles.visible : ''}`}
      aria-labelledby={`${id}-heading`}
    >
      <div className={styles.header}>
        <Badge tone="butter">
          <Laugh size={14} />
          <span>{strings.jokesBadge}</span>
        </Badge>
        <h2 id={`${id}-heading`} className={styles.heading}>
          {strings.jokesHeading}
        </h2>
      </div>

      <div className={styles.grid}>
        {validJokes.map((joke, idx) => {
          const sticker = stickers[idx % stickers.length];
          const toneClass =
            idx % 3 === 0
              ? styles.bubblePink
              : idx % 3 === 1
                ? styles.bubbleLavender
                : styles.bubblePeach;

          return (
            <article key={joke.id} className={`${styles.bubbleCard} ${toneClass}`}>
              <div className={styles.stickerRow}>
                <span className={styles.sticker}>
                  <Sparkles size={12} />
                  <span>{sticker}</span>
                </span>
                {joke.nickname?.trim() && (
                  <span className={styles.nicknameTag}>@{joke.nickname.trim()}</span>
                )}
              </div>

              {joke.punchline.trim() && (
                <blockquote className={styles.quote}>
                  &ldquo;{joke.punchline}&rdquo;
                </blockquote>
              )}

              {joke.backstory.trim() && (
                <p className={styles.backstory}>{joke.backstory}</p>
              )}

              <span className={styles.tail} aria-hidden="true" />
            </article>
          );
        })}
      </div>
    </section>
  );
}
