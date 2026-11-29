import type { SurpriseLanguage } from '../../types/api';
import { getExperienceStrings } from '../../utils/occasionCopy';
import styles from './ExperienceProgress.module.css';

export interface ChapterNavItem {
  id: string;
  label: string;
}

interface ExperienceProgressProps {
  chapters: ReadonlyArray<ChapterNavItem>;
  activeChapterId: string;
  scrollPercent: number;
  recipientName: string;
  language?: SurpriseLanguage;
}

export function ExperienceProgress({
  chapters,
  activeChapterId,
  scrollPercent,
  recipientName,
  language = 'en',
}: ExperienceProgressProps) {
  const strings = getExperienceStrings(language);

  function scrollToChapter(chapterId: string) {
    const el = document.getElementById(chapterId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <nav className={styles.bar} aria-label="Surprise story progress">
      <div className={styles.track} aria-hidden="true">
        <div
          className={styles.fill}
          style={{ width: `${Math.min(100, Math.max(4, scrollPercent))}%` }}
        />
      </div>
      <div className={styles.inner}>
        <span className={styles.recipientTag}>
          {language === 'hi'
            ? `${recipientName} के लिए`
            : `${strings.navForPrefix} ${recipientName}`}
        </span>
        <div className={styles.dots}>
          {chapters.map((chapter, index) => {
            const isActive = chapter.id === activeChapterId;
            return (
              <button
                key={chapter.id}
                type="button"
                className={`${styles.dotBtn} ${isActive ? styles.dotBtnActive : ''}`}
                onClick={() => scrollToChapter(chapter.id)}
                aria-label={`Jump to ${chapter.label}`}
                aria-current={isActive ? 'step' : undefined}
                title={chapter.label}
              >
                <span className={styles.dotIndex}>{index + 1}</span>
                <span className={styles.dotLabel}>{chapter.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
