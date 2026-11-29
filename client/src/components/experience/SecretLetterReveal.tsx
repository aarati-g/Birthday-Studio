import { useEffect, useRef, useState } from 'react';
import { Heart, LockOpen, Mail } from 'lucide-react';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import type { SurpriseLanguage } from '../../types/api';
import { getExperienceStrings } from '../../utils/occasionCopy';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import styles from './SecretLetterReveal.module.css';

interface SecretLetterRevealProps {
  id: string;
  recipientName: string;
  unlockPrompt?: string;
  secretMessage: string;
  senderSignature?: string;
  language?: SurpriseLanguage;
}

export function SecretLetterReveal({
  id,
  recipientName,
  unlockPrompt,
  secretMessage,
  senderSignature,
  language = 'en',
}: SecretLetterRevealProps) {
  const { ref, isVisible } = useScrollReveal<HTMLElement>();
  const [stage, setStage] = useState<'closed' | 'opening' | 'open'>('closed');
  const timerRef = useRef<number | null>(null);
  const strings = getExperienceStrings(language);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!secretMessage.trim()) {
    return null;
  }

  function handleOpenEnvelope() {
    if (stage !== 'closed') return;
    setStage('opening');
    timerRef.current = window.setTimeout(() => {
      setStage('open');
    }, 420);
  }

  const promptText = unlockPrompt?.trim() || strings.secretDefaultPrompt;

  return (
    <section
      id={id}
      ref={ref}
      className={`${styles.section} ${isVisible ? styles.visible : ''}`}
      aria-labelledby={`${id}-heading`}
    >
      <div className={styles.stageBox}>
        {stage !== 'open' ? (
          <div
            className={`${styles.envelopeShell} ${
              stage === 'opening' ? styles.envelopeOpening : ''
            }`}
          >
            <div className={styles.flap} aria-hidden="true" />
            <div className={styles.envelopeBody}>
              <span className={styles.waxSeal} aria-hidden="true">
                <Mail size={26} />
              </span>
              <h2 id={`${id}-heading`} className={styles.promptTitle}>
                {promptText}
              </h2>
              <p className={styles.promptSub}>{strings.secretEnvelopeHint(recipientName)}</p>
              <Button
                variant="primary"
                size="lg"
                icon={<LockOpen size={18} />}
                onClick={handleOpenEnvelope}
                aria-expanded={false}
              >
                {strings.openSecretBtn}
              </Button>
            </div>
          </div>
        ) : (
          <article className={styles.letterCard} aria-live="polite">
            <Badge tone="pink">
              <Heart size={13} fill="currentColor" />
              <span>{strings.secretLetterBadge(recipientName)}</span>
            </Badge>
            <h2 id={`${id}-heading`} className={styles.letterHeading}>
              {strings.secretHeading}
            </h2>
            <p className={styles.letterBody}>{secretMessage}</p>
            {senderSignature?.trim() && (
              <p className={styles.signature}>{senderSignature}</p>
            )}
          </article>
        )}
      </div>
    </section>
  );
}
