import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Gift,
  Heart,
  HelpCircle,
  LockOpen,
  Mail,
  Music,
  Sparkles,
} from 'lucide-react';
import { ApiClientError } from '../services/apiClient';
import * as surprisesApi from '../services/surprisesApi';
import type { RecipientSurpriseView } from '../types/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { PolaroidCard } from '../components/ui/PolaroidCard';
import { ErrorBanner, LoadingState } from '../components/ui/StateFeedback';
import styles from './SurprisePreviewPage.module.css';

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function SurprisePreviewPage({ mode }: { mode: 'owner-preview' | 'public' }) {
  const { id, slug } = useParams<{ id?: string; slug?: string }>();
  const [surprise, setSurprise] = useState<RecipientSurpriseView | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [revealedQuestions, setRevealedQuestions] = useState<Record<string, boolean>>({});
  const [envelopeOpen, setEnvelopeOpen] = useState(false);

  const loadView = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      if (mode === 'owner-preview' && id) {
        const res = await surprisesApi.getOwnerPreview(id);
        setSurprise(res.surprise);
      } else if (mode === 'public' && slug) {
        const res = await surprisesApi.getPublicSurprise(slug);
        setSurprise(res.surprise);
      } else {
        setError('Invalid surprise link.');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Could not load this birthday surprise.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [mode, id, slug]);

  useEffect(() => {
    loadView();
  }, [loadView]);

  if (isLoading) {
    return <LoadingState message="Unwrapping birthday surprise..." />;
  }

  if (error || !surprise) {
    return (
      <div className={styles.page}>
        {mode === 'owner-preview' && id && (
          <Link to={`/surprises/${id}/edit`} className={styles.backPill}>
            <ArrowLeft size={16} />
            <span>Back to Editor</span>
          </Link>
        )}
        <ErrorBanner message={error || 'This surprise could not be found.'} />
      </div>
    );
  }

  const momentsSection = surprise.sections.find(
    (s) => s.sectionKey === 'captions_moments'
  );
  const moments = Array.isArray(momentsSection?.content?.moments)
    ? (momentsSection.content.moments as Array<{
        id: string;
        title: string;
        dateLabel: string;
        caption: string;
      }>).filter((m) => m.title || m.caption)
    : [];

  const jokesSection = surprise.sections.find((s) => s.sectionKey === 'inside_jokes');
  const jokes = Array.isArray(jokesSection?.content?.jokes)
    ? (jokesSection.content.jokes as Array<{
        id: string;
        punchline: string;
        backstory: string;
      }>).filter((j) => j.punchline || j.backstory)
    : [];

  const factsSection = surprise.sections.find(
    (s) => s.sectionKey === 'friendship_facts'
  );
  const appreciationNote = String(factsSection?.content?.appreciationNote ?? '').trim();
  const questions = Array.isArray(factsSection?.content?.questions)
    ? (factsSection.content.questions as Array<{
        id: string;
        question: string;
        answer: string;
        hint: string;
      }>).filter((q) => q.question)
    : [];

  const songSection = surprise.sections.find((s) => s.sectionKey === 'dedicated_song');
  const songTitle = String(songSection?.content?.songTitle ?? '');
  const songArtist = String(songSection?.content?.artist ?? '');
  const songUrl = String(songSection?.content?.musicUrl ?? '');
  const songNote = String(songSection?.content?.dedicationNote ?? '');

  const secretSection = surprise.sections.find(
    (s) => s.sectionKey === 'secret_message'
  );
  const unlockPrompt =
    String(secretSection?.content?.unlockPrompt ?? '') ||
    'Tap to unseal your birthday letter';
  const secretMessage = String(secretSection?.content?.message ?? '');
  const senderSignature = String(secretSection?.content?.senderSignature ?? '');

  return (
    <div className={`${styles.page} reveal-up`}>
      {mode === 'owner-preview' && id && (
        <div className={styles.previewRibbon}>
          <div className={styles.ribbonCopy}>
            <Sparkles size={16} />
            <span>
              <strong>Recipient Preview Mode</strong> — This is how{' '}
              {surprise.recipientName} will experience their surprise.
            </span>
          </div>
          <Link to={`/surprises/${id}/edit`}>
            <Button variant="secondary" size="sm" icon={<ArrowLeft size={14} />}>
              Back to Editor
            </Button>
          </Link>
        </div>
      )}

      <section className={styles.hero}>
        <PolaroidCard
          tilt="left"
          tapeColor="pink"
          tint="butter"
          caption={`Happy Birthday, ${surprise.recipientName}!`}
          className={styles.heroPolaroid}
        >
          <div className={styles.heroBadges}>
            <Badge tone="pink">{surprise.relationship}</Badge>
            <Badge tone="lavender">
              <Calendar size={13} />
              <span>{surprise.birthdayDate}</span>
            </Badge>
          </div>
          <h1 className={styles.heroTitle}>{surprise.title}</h1>
          <p className={styles.heroIntro}>{surprise.personalIntro}</p>
        </PolaroidCard>
      </section>

      {moments.length > 0 && (
        <section className={styles.chapter}>
          <h2 className={styles.chapterTitle}>Memorable Moments</h2>
          <div className={styles.polaroidGrid}>
            {moments.map((moment, idx) => (
              <PolaroidCard
                key={moment.id}
                tilt={idx % 2 === 0 ? 'left' : 'right'}
                tapeColor={idx % 2 === 0 ? 'butter' : 'lavender'}
                tint={idx % 2 === 0 ? 'pink' : 'lavender'}
                caption={moment.dateLabel || 'Unforgettable'}
              >
                <h3 className={styles.momentTitle}>{moment.title || 'A Favorite Memory'}</h3>
                <p className={styles.momentCaption}>{moment.caption}</p>
              </PolaroidCard>
            ))}
          </div>
        </section>
      )}

      {jokes.length > 0 && (
        <section className={styles.chapter}>
          <h2 className={styles.chapterTitle}>Inside Jokes &amp; Funny Incidents</h2>
          <div className={styles.cardGrid}>
            {jokes.map((joke) => (
              <div key={joke.id} className={styles.jokeCard}>
                <p className={styles.jokeQuote}>&ldquo;{joke.punchline}&rdquo;</p>
                {joke.backstory && <p className={styles.jokeBackstory}>{joke.backstory}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {(appreciationNote || questions.length > 0) && (
        <section className={styles.chapter}>
          <h2 className={styles.chapterTitle}>Friendship Notes &amp; Trivia</h2>
          {appreciationNote && (
            <div className={styles.jokeCard}>
              <p className={styles.heroIntro}>{appreciationNote}</p>
            </div>
          )}
          {questions.length > 0 && (
            <div className={styles.cardGrid}>
              {questions.map((item) => {
                const revealed = Boolean(revealedQuestions[item.id]);
                return (
                  <div key={item.id} className={styles.triviaCard}>
                    <div className={styles.triviaTop}>
                      <HelpCircle size={18} />
                      <h3>{item.question}</h3>
                    </div>
                    {item.hint && !revealed && (
                      <p className={styles.triviaHint}>Hint: {item.hint}</p>
                    )}
                    {revealed ? (
                      <p className={styles.triviaAnswer}>{item.answer}</p>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setRevealedQuestions((prev) => ({ ...prev, [item.id]: true }))
                        }
                      >
                        Reveal Answer
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {(songTitle || songNote || songUrl) && (
        <section className={styles.chapter}>
          <div className={styles.songCard}>
            <div className={styles.songIcon}>
              <Music size={24} />
            </div>
            <div className={styles.songBody}>
              <Badge tone="lavender">Dedicated Soundtrack</Badge>
              <h2 className={styles.songTitle}>
                {songTitle || 'Your Birthday Song'}
                {songArtist ? ` — ${songArtist}` : ''}
              </h2>
              {songNote && <p className={styles.songNote}>{songNote}</p>}
              {isSafeHttpUrl(songUrl) && (
                <a
                  href={songUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.songLink}
                >
                  <Button variant="primary" size="sm" icon={<ExternalLink size={15} />}>
                    Listen to Track
                  </Button>
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {secretMessage && (
        <section className={styles.chapter}>
          <div className={styles.envelopeCard}>
            {!envelopeOpen ? (
              <div className={styles.envelopeClosed}>
                <Mail size={34} />
                <h2>Final Secret Message</h2>
                <p>{unlockPrompt}</p>
                <Button
                  variant="primary"
                  size="lg"
                  icon={<LockOpen size={18} />}
                  onClick={() => setEnvelopeOpen(true)}
                >
                  Open Secret Message
                </Button>
              </div>
            ) : (
              <div className={styles.envelopeOpened}>
                <Badge tone="pink">
                  <Heart size={13} />
                  <span>Just for {surprise.recipientName}</span>
                </Badge>
                <p className={styles.secretText}>{secretMessage}</p>
                {senderSignature && (
                  <p className={styles.signature}>{senderSignature}</p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {moments.length === 0 &&
        jokes.length === 0 &&
        !appreciationNote &&
        questions.length === 0 &&
        !songTitle &&
        !secretMessage && (
          <section className={styles.chapter}>
            <div className={styles.foundationNote}>
              <Gift size={22} />
              <p>
                More memory chapters (photos, inside jokes, trivia, soundtrack, and
                secret message) will appear here as they are added in the Surprise Studio.
              </p>
            </div>
          </section>
        )}
    </div>
  );
}
