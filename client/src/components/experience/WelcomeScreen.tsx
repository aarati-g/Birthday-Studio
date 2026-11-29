import { Gift, Heart, Sparkles } from 'lucide-react';
import type { Occasion, Relationship, SurpriseLanguage } from '../../types/api';
import { getExperienceStrings, getOccasionCopy } from '../../utils/occasionCopy';
import { formatRelationshipLabel } from '../../utils/themeConfig';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import styles from './WelcomeScreen.module.css';

interface WelcomeScreenProps {
  recipientName: string;
  relationship: Relationship;
  customRelationship?: string | null;
  occasion: Occasion;
  customOccasion?: string | null;
  language?: SurpriseLanguage;
  title: string;
  surpriseDate: string | null;
  onOpenSurprise: () => void;
}

function formatSurpriseDate(dateStr: string, language: SurpriseLanguage): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(language === 'hi' ? 'hi-IN' : undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function WelcomeScreen({
  recipientName,
  relationship,
  customRelationship,
  occasion,
  customOccasion,
  language = 'en',
  title,
  surpriseDate,
  onOpenSurprise,
}: WelcomeScreenProps) {
  const copy = getOccasionCopy({
    occasion,
    customOccasion,
    recipientName,
    relationship,
    language,
  });
  const strings = getExperienceStrings(language);
  const relationLabel = formatRelationshipLabel(relationship, customRelationship, language);

  return (
    <section className={styles.stage} aria-label="Surprise welcome screen" lang={language}>
      <div className={styles.decorLayer} aria-hidden="true">
        <span className={`${styles.floatingHeart} ${styles.h1}`}>
          <Heart size={24} fill="currentColor" />
        </span>
        <span className={`${styles.floatingHeart} ${styles.h2}`}>
          <Heart size={18} fill="currentColor" />
        </span>
        <span className={`${styles.floatingHeart} ${styles.h3}`}>
          <Sparkles size={22} />
        </span>
        <span className={`${styles.floatingHeart} ${styles.h4}`}>
          <Sparkles size={16} />
        </span>
        <span className={`${styles.floatingHeart} ${styles.h5}`}>
          <Heart size={20} fill="currentColor" />
        </span>
      </div>

      <div className={styles.card}>
        <div className={styles.badges}>
          <Badge tone="pink">{copy.badgeLabel}</Badge>
          <Badge tone="lavender">{relationLabel}</Badge>
          {surpriseDate && (
            <Badge tone="butter">{formatSurpriseDate(surpriseDate, language)}</Badge>
          )}
        </div>

        <p className={styles.eyebrow}>{copy.welcomeEyebrow}</p>
        <h1 className={styles.recipientName}>{recipientName}</h1>
        <p className={styles.subtitle}>{title}</p>

        <div className={styles.ctaWrap}>
          <Button
            variant="primary"
            size="lg"
            icon={<Gift size={20} />}
            onClick={onOpenSurprise}
            className={styles.openBtn}
          >
            {strings.openSurpriseBtn}
          </Button>
        </div>

        <p className={styles.hint}>{strings.welcomeHint}</p>
      </div>
    </section>
  );
}
