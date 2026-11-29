import { Feather, Heart } from 'lucide-react';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import type { SurpriseLanguage } from '../../types/api';
import { getExperienceStrings } from '../../utils/occasionCopy';
import { Badge } from '../ui/Badge';
import styles from './PersonalMessageSection.module.css';

interface PersonalMessageSectionProps {
  id: string;
  recipientName: string;
  badgeLabel?: string;
  message: string;
  language?: SurpriseLanguage;
}

export function PersonalMessageSection({
  id,
  recipientName,
  badgeLabel = 'Personal Note',
  message,
  language = 'en',
}: PersonalMessageSectionProps) {
  const { ref, isVisible } = useScrollReveal<HTMLElement>();
  const strings = getExperienceStrings(language);

  if (!message.trim()) {
    return null;
  }

  return (
    <section
      id={id}
      ref={ref}
      className={`${styles.section} ${isVisible ? styles.visible : ''}`}
      aria-labelledby={`${id}-heading`}
    >
      <div className={styles.paper}>
        <span className={styles.cornerHeart} aria-hidden="true">
          <Heart size={20} fill="currentColor" />
        </span>

        <div className={styles.header}>
          <Badge tone="peach">
            <Feather size={14} />
            <span>{badgeLabel}</span>
          </Badge>
          <h2 id={`${id}-heading`} className={styles.heading}>
            {strings.dearPrefix(recipientName)}
          </h2>
        </div>

        <p className={styles.message}>{message}</p>
      </div>
    </section>
  );
}
