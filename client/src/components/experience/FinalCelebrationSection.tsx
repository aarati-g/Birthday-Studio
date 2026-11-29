import { useState } from 'react';
import { Flower2, Heart, PartyPopper, RotateCcw, Sparkles } from 'lucide-react';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import type { Occasion, Relationship, SurpriseLanguage } from '../../types/api';
import { getExperienceStrings, getOccasionCopy } from '../../utils/occasionCopy';
import { Button } from '../ui/Button';
import styles from './FinalCelebrationSection.module.css';

interface FinalCelebrationSectionProps {
  id: string;
  recipientName: string;
  relationship: Relationship;
  occasion: Occasion;
  customOccasion?: string | null;
  language?: SurpriseLanguage;
  finalMessage?: string | null;
  onRestart: () => void;
}

const PARTICLES = Array.from({ length: 18 }, (_, i) => i);

export function FinalCelebrationSection({
  id,
  recipientName,
  relationship,
  occasion,
  customOccasion,
  language = 'en',
  finalMessage,
  onRestart,
}: FinalCelebrationSectionProps) {
  const { ref, isVisible } = useScrollReveal<HTMLElement>();
  const [burstKey, setBurstKey] = useState(0);
  const strings = getExperienceStrings(language);
  const copy = getOccasionCopy({
    occasion,
    customOccasion,
    recipientName,
    relationship,
    language,
    finalMessage,
  });

  const effectIcon =
    copy.finaleEffect === 'confetti' ? (
      <PartyPopper size={17} />
    ) : copy.finaleEffect === 'hearts' ? (
      <Heart size={17} fill="currentColor" />
    ) : copy.finaleEffect === 'petals' ? (
      <Flower2 size={17} />
    ) : (
      <Sparkles size={17} />
    );

  return (
    <section
      id={id}
      ref={ref}
      className={`${styles.section} ${isVisible ? styles.visible : ''}`}
      aria-labelledby={`${id}-heading`}
      data-finale-effect={copy.finaleEffect}
    >
      <div className={styles.finaleCard}>
        <div key={burstKey} className={styles.confettiLayer} aria-hidden="true">
          {PARTICLES.map((piece) => (
            <span
              key={piece}
              className={`${styles.particleBase} ${styles[copy.finaleEffect]} ${styles[`c${piece % 5}`]}`}
              style={{
                left: `${5 + ((piece * 11) % 90)}%`,
                animationDelay: `${(piece % 6) * 180}ms`,
              }}
            >
              {copy.finaleEffect === 'hearts' ? '❤️' : copy.finaleEffect === 'sparkles' ? '✨' : null}
            </span>
          ))}
        </div>

        <div className={styles.heartsRow} aria-hidden="true">
          <Heart size={20} fill="currentColor" />
          <Sparkles size={22} />
          <Heart size={20} fill="currentColor" />
        </div>

        <h2 id={`${id}-heading`} className={styles.title}>
          {copy.finaleHeading}
        </h2>

        <p className={styles.message}>{copy.finaleMessage}</p>

        <div className={styles.actions}>
          <Button
            variant="butter"
            size="md"
            icon={effectIcon}
            onClick={() => setBurstKey((k) => k + 1)}
          >
            {copy.finaleEffectButtonLabel}
          </Button>
          <Button
            variant="primary"
            size="md"
            icon={<RotateCcw size={17} />}
            onClick={onRestart}
          >
            {strings.replayBtn}
          </Button>
        </div>
      </div>
    </section>
  );
}
