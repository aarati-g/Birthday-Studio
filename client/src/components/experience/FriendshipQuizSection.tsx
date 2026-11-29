import { useState } from 'react';
import { CheckCircle2, HeartHandshake, HelpCircle, Sparkles } from 'lucide-react';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import type { SurpriseLanguage } from '../../types/api';
import type { TriviaQuestionItem } from '../../types/experience';
import { getExperienceStrings } from '../../utils/occasionCopy';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import styles from './FriendshipQuizSection.module.css';

interface FriendshipQuizSectionProps {
  id: string;
  facts: string[];
  appreciationNote?: string;
  questions: TriviaQuestionItem[];
  language?: SurpriseLanguage;
}

export function FriendshipQuizSection({
  id,
  facts,
  appreciationNote,
  questions,
  language = 'en',
}: FriendshipQuizSectionProps) {
  const validFacts = facts.map((f) => f.trim()).filter(Boolean);
  const validQuestions = questions.filter((q) => q.question.trim());
  const hasNote = Boolean(appreciationNote?.trim());
  const { ref, isVisible } = useScrollReveal<HTMLElement>();
  const strings = getExperienceStrings(language);

  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  if (validFacts.length === 0 && validQuestions.length === 0 && !hasNote) {
    return null;
  }

  const revealedCount = validQuestions.filter((q) => revealedIds[q.id]).length;
  const progressPercent =
    validQuestions.length > 0
      ? Math.round((revealedCount / validQuestions.length) * 100)
      : 0;

  return (
    <section
      id={id}
      ref={ref}
      className={`${styles.section} ${isVisible ? styles.visible : ''}`}
      aria-labelledby={`${id}-heading`}
    >
      <div className={styles.header}>
        <Badge tone="lavender">
          <HeartHandshake size={14} />
          <span>{strings.quizBadge}</span>
        </Badge>
        <h2 id={`${id}-heading`} className={styles.heading}>
          {strings.quizHeading}
        </h2>
      </div>

      {hasNote && (
        <div className={styles.noteCard}>
          <p className={styles.noteText}>{appreciationNote}</p>
        </div>
      )}

      {validFacts.length > 0 && (
        <div className={styles.factsWrap}>
          {validFacts.map((fact, idx) => (
            <div key={`${fact}-${idx}`} className={styles.factChip}>
              <Sparkles size={15} />
              <span>{fact}</span>
            </div>
          ))}
        </div>
      )}

      {validQuestions.length > 0 && (
        <div className={styles.quizContainer}>
          <div className={styles.progressHeader}>
            <span className={styles.progressText}>
              {strings.memoriesUnlocked(revealedCount, validQuestions.length)}
            </span>
            <div className={styles.progressBar} aria-hidden="true">
              <div
                className={styles.progressFill}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className={styles.questionGrid}>
            {validQuestions.map((item, index) => {
              const isRevealed = Boolean(revealedIds[item.id]);
              return (
                <article
                  key={item.id}
                  className={`${styles.quizCard} ${isRevealed ? styles.quizCardRevealed : ''}`}
                >
                  <div className={styles.quizTop}>
                    <span className={styles.qBadge}>Q{index + 1}</span>
                    {isRevealed ? (
                      <span className={styles.unlockedPill}>
                        <CheckCircle2 size={14} />
                        <span>{strings.unlockedPill}</span>
                      </span>
                    ) : (
                      <HelpCircle size={18} className={styles.qIcon} />
                    )}
                  </div>

                  <h3 className={styles.questionText}>{item.question}</h3>

                  {item.hint.trim() && !isRevealed && (
                    <p className={styles.hintText}>
                      {strings.hintPrefix} {item.hint}
                    </p>
                  )}

                  {isRevealed ? (
                    <div className={styles.answerBox}>
                      <span className={styles.answerLabel}>{strings.answerLabel}</span>
                      <p className={styles.answerText}>
                        {item.answer.trim() || strings.defaultQuizAnswer}
                      </p>
                    </div>
                  ) : (
                    <div className={styles.revealBtnWrap}>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setRevealedIds((prev) => ({ ...prev, [item.id]: true }))
                        }
                      >
                        {strings.revealAnswerBtn}
                      </Button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
