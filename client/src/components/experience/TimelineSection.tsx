import { CalendarHeart, Clock } from 'lucide-react';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import type { SurpriseLanguage } from '../../types/api';
import type { TimelineMomentItem } from '../../types/experience';
import { isSafeHttpUrl } from '../../utils/musicEmbed';
import { getExperienceStrings } from '../../utils/occasionCopy';
import { Badge } from '../ui/Badge';
import styles from './TimelineSection.module.css';

interface TimelineSectionProps {
  id: string;
  moments: TimelineMomentItem[];
  language?: SurpriseLanguage;
}

export function TimelineSection({ id, moments, language = 'en' }: TimelineSectionProps) {
  const validMoments = moments.filter((m) => m.title.trim() || m.caption.trim());
  const { ref, isVisible } = useScrollReveal<HTMLElement>();
  const strings = getExperienceStrings(language);

  if (validMoments.length === 0) {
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
        <Badge tone="lavender">
          <Clock size={14} />
          <span>{strings.timelineBadge}</span>
        </Badge>
        <h2 id={`${id}-heading`} className={styles.heading}>
          {strings.timelineHeading}
        </h2>
      </div>

      <div className={styles.timeline}>
        <div className={styles.spine} aria-hidden="true" />
        {validMoments.map((moment, idx) => {
          const sideClass = idx % 2 === 0 ? styles.leftItem : styles.rightItem;
          return (
            <article key={moment.id} className={`${styles.item} ${sideClass}`}>
              <span className={styles.node} aria-hidden="true">
                <CalendarHeart size={14} />
              </span>
              <div className={styles.card}>
                {moment.dateLabel.trim() && (
                  <span className={styles.datePill}>{moment.dateLabel}</span>
                )}
                <h3 className={styles.cardTitle}>
                  {moment.title.trim() ||
                    (language === 'hi' ? 'एक पसंदीदा याद' : 'A Favorite Memory')}
                </h3>
                {moment.photoUrl && isSafeHttpUrl(moment.photoUrl) && (
                  <div className={styles.photoWrap}>
                    <img
                      src={moment.photoUrl}
                      alt={moment.title || 'Timeline memory'}
                      loading="lazy"
                      className={styles.photo}
                    />
                  </div>
                )}
                {moment.caption.trim() && (
                  <p className={styles.cardDesc}>{moment.caption}</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
