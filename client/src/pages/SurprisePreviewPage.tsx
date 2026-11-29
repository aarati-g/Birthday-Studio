import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Monitor,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { ApiClientError } from '../services/apiClient';
import * as surprisesApi from '../services/surprisesApi';
import type { RecipientSurpriseView, SurpriseLanguage } from '../types/api';
import type {
  InsideJokeItem,
  PhotoMemoryItem,
  TimelineMomentItem,
  TriviaQuestionItem,
} from '../types/experience';
import { getExperienceStrings, getOccasionCopy } from '../utils/occasionCopy';
import {
  formatRelationshipLabel,
  resolveSurpriseTheme,
  themeToCssStyle,
} from '../utils/themeConfig';
import { DedicatedSongSection } from '../components/experience/DedicatedSongSection';
import { ExperienceBackground } from '../components/experience/ExperienceBackground';
import {
  ExperienceProgress,
  type ChapterNavItem,
} from '../components/experience/ExperienceProgress';
import { FinalCelebrationSection } from '../components/experience/FinalCelebrationSection';
import { FriendshipQuizSection } from '../components/experience/FriendshipQuizSection';
import { InsideJokesSection } from '../components/experience/InsideJokesSection';
import { PersonalMessageSection } from '../components/experience/PersonalMessageSection';
import { PhotoGallerySection } from '../components/experience/PhotoGallerySection';
import { SecretLetterReveal } from '../components/experience/SecretLetterReveal';
import { TimelineSection } from '../components/experience/TimelineSection';
import { WelcomeScreen } from '../components/experience/WelcomeScreen';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { PolaroidCard } from '../components/ui/PolaroidCard';
import { ErrorBanner, LoadingState } from '../components/ui/StateFeedback';
import styles from './SurprisePreviewPage.module.css';

function formatCelebrationDate(dateStr: string, language: SurpriseLanguage): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(language === 'hi' ? 'hi-IN' : undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function SurprisePreviewPage({ mode }: { mode: 'owner-preview' | 'public' }) {
  const { id, slug } = useParams<{ id?: string; slug?: string }>();
  const [surprise, setSurprise] = useState<RecipientSurpriseView | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [hasOpenedSurprise, setHasOpenedSurprise] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [activeChapterId, setActiveChapterId] = useState('chapter-celebration');
  const [scrollPercent, setScrollPercent] = useState(8);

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
        setError('Could not load this surprise.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [mode, id, slug]);

  useEffect(() => {
    loadView();
  }, [loadView]);

  const parsedContent = useMemo(() => {
    if (!surprise) return null;

    const photoSection = surprise.sections.find((s) => s.sectionKey === 'photo_memories');
    const galleryIntroNote = String(photoSection?.content?.introNote ?? '');
    const photos = Array.isArray(photoSection?.content?.photos)
      ? (photoSection.content.photos as PhotoMemoryItem[])
      : [];

    const momentsSection = surprise.sections.find(
      (s) => s.sectionKey === 'captions_moments'
    );
    const moments = Array.isArray(momentsSection?.content?.moments)
      ? (momentsSection.content.moments as TimelineMomentItem[])
      : [];

    const jokesSection = surprise.sections.find((s) => s.sectionKey === 'inside_jokes');
    const jokes = Array.isArray(jokesSection?.content?.jokes)
      ? (jokesSection.content.jokes as InsideJokeItem[])
      : [];

    const factsSection = surprise.sections.find(
      (s) => s.sectionKey === 'friendship_facts'
    );
    const appreciationNote = String(factsSection?.content?.appreciationNote ?? '');
    const facts = Array.isArray(factsSection?.content?.facts)
      ? (factsSection.content.facts as string[])
      : [];
    const questions = Array.isArray(factsSection?.content?.questions)
      ? (factsSection.content.questions as TriviaQuestionItem[])
      : [];

    const songSection = surprise.sections.find((s) => s.sectionKey === 'dedicated_song');
    const songTitle = String(songSection?.content?.songTitle ?? '');
    const songArtist = String(songSection?.content?.artist ?? '');
    const songCoverUrl = String(songSection?.content?.coverUrl ?? '');
    const songUrl = String(songSection?.content?.musicUrl ?? '');
    const songNote = String(songSection?.content?.dedicationNote ?? '');

    const secretSection = surprise.sections.find(
      (s) => s.sectionKey === 'secret_message'
    );
    const unlockPrompt = String(secretSection?.content?.unlockPrompt ?? '');
    const secretMessage = String(secretSection?.content?.message ?? '');
    const senderSignature = String(secretSection?.content?.senderSignature ?? '');

    return {
      galleryIntroNote,
      photos,
      moments,
      jokes,
      appreciationNote,
      facts,
      questions,
      songTitle,
      songArtist,
      songCoverUrl,
      songUrl,
      songNote,
      unlockPrompt,
      secretMessage,
      senderSignature,
    };
  }, [surprise]);

  const language: SurpriseLanguage = surprise?.language ?? 'en';
  const strings = getExperienceStrings(language);

  const chapters = useMemo<ChapterNavItem[]>(() => {
    if (!surprise || !parsedContent) return [];
    const list: ChapterNavItem[] = [
      { id: 'chapter-celebration', label: strings.chapters.intro },
    ];
    if (
      parsedContent.photos.some((p) => p.url?.trim()) ||
      parsedContent.galleryIntroNote.trim()
    ) {
      list.push({ id: 'chapter-photos', label: strings.chapters.photos });
    }
    if (parsedContent.moments.some((m) => m.title?.trim() || m.caption?.trim())) {
      list.push({ id: 'chapter-timeline', label: strings.chapters.timeline });
    }
    if (parsedContent.jokes.some((j) => j.punchline?.trim() || j.backstory?.trim())) {
      list.push({ id: 'chapter-jokes', label: strings.chapters.jokes });
    }
    if (
      parsedContent.facts.some((f) => f.trim()) ||
      parsedContent.questions.some((q) => q.question?.trim()) ||
      parsedContent.appreciationNote.trim()
    ) {
      list.push({ id: 'chapter-quiz', label: strings.chapters.quiz });
    }
    if (
      parsedContent.songTitle.trim() ||
      parsedContent.songNote.trim() ||
      parsedContent.songUrl.trim()
    ) {
      list.push({ id: 'chapter-song', label: strings.chapters.song });
    }
    if (surprise.personalIntro.trim()) {
      list.push({ id: 'chapter-message', label: strings.chapters.message });
    }
    if (parsedContent.secretMessage.trim()) {
      list.push({ id: 'chapter-secret', label: strings.chapters.secret });
    }
    list.push({ id: 'chapter-finale', label: strings.chapters.finale });
    return list;
  }, [surprise, parsedContent, strings]);

  useEffect(() => {
    if (!hasOpenedSurprise || chapters.length === 0) return;

    function handleScroll() {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        const pct = Math.round((window.scrollY / docHeight) * 100);
        setScrollPercent(Math.max(6, Math.min(100, pct)));
      } else {
        setScrollPercent(100);
      }

      for (let i = chapters.length - 1; i >= 0; i -= 1) {
        const el = document.getElementById(chapters[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 220) {
            setActiveChapterId(chapters[i].id);
            break;
          }
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [hasOpenedSurprise, chapters]);

  function scrollPageToTop() {
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }

  function handleOpenSurprise() {
    setHasOpenedSurprise(true);
    setActiveChapterId('chapter-celebration');
    setScrollPercent(10);
    window.requestAnimationFrame(scrollPageToTop);
  }

  function handleRestart() {
    setHasOpenedSurprise(false);
    setActiveChapterId('chapter-celebration');
    setScrollPercent(8);
    window.requestAnimationFrame(scrollPageToTop);
  }

  if (isLoading) {
    return (
      <div className={styles.recipientShell}>
        <LoadingState message="Unwrapping your surprise..." />
      </div>
    );
  }

  if (error || !surprise || !parsedContent) {
    return (
      <div className={styles.recipientShell}>
        <div className={styles.errorStage}>
          {mode === 'owner-preview' && id && (
            <Link to={`/surprises/${id}/edit`} className={styles.backPill}>
              <ArrowLeft size={16} />
              <span>Back to Editor</span>
            </Link>
          )}
          <ErrorBanner message={error || 'This surprise could not be found.'} />
        </div>
      </div>
    );
  }

  const occasion = surprise.occasion ?? 'Birthday';
  const surpriseDate = surprise.surpriseDate ?? (surprise.birthdayDate || null);
  const theme = resolveSurpriseTheme(surprise.themePreset, surprise.relationship);
  const relationLabel = formatRelationshipLabel(
    surprise.relationship,
    surprise.customRelationship,
    language
  );
  const copy = getOccasionCopy({
    occasion,
    customOccasion: surprise.customOccasion,
    recipientName: surprise.recipientName,
    relationship: surprise.relationship,
    language,
    finalMessage: surprise.finalMessage,
  });

  return (
    <div
      className={styles.recipientShell}
      data-surprise-theme={theme.key}
      data-surprise-language={language}
      style={themeToCssStyle(theme)}
      lang={language}
    >
      <ExperienceBackground animationType={theme.animationType} />

      {mode === 'owner-preview' && id && (
        <div className={styles.previewRibbon}>
          <div className={styles.ribbonCopy}>
            <Sparkles size={16} />
            <span>
              <strong>Recipient Preview</strong> — Testing {surprise.recipientName}&apos;s
              surprise ({theme.name})
            </span>
          </div>
          <div className={styles.ribbonControls}>
            <div className={styles.viewportSwitch} role="group" aria-label="Preview screen size">
              <button
                type="button"
                className={`${styles.vpBtn} ${
                  previewViewport === 'desktop' ? styles.vpBtnActive : ''
                }`}
                onClick={() => setPreviewViewport('desktop')}
              >
                <Monitor size={14} />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                className={`${styles.vpBtn} ${
                  previewViewport === 'mobile' ? styles.vpBtnActive : ''
                }`}
                onClick={() => setPreviewViewport('mobile')}
              >
                <Smartphone size={14} />
                <span>Mobile</span>
              </button>
            </div>
            <Link to={`/surprises/${id}/edit`}>
              <Button variant="secondary" size="sm" icon={<ArrowLeft size={14} />}>
                Back to Editor
              </Button>
            </Link>
          </div>
        </div>
      )}

      <div
        className={`${styles.experienceCanvas} ${
          mode === 'owner-preview' && previewViewport === 'mobile'
            ? styles.mobilePreviewFrame
            : ''
        }`}
      >
        {!hasOpenedSurprise ? (
          <div className={styles.welcomeWrap}>
            <WelcomeScreen
              recipientName={surprise.recipientName}
              relationship={surprise.relationship}
              customRelationship={surprise.customRelationship}
              occasion={occasion}
              customOccasion={surprise.customOccasion}
              language={language}
              title={surprise.title}
              surpriseDate={surpriseDate}
              onOpenSurprise={handleOpenSurprise}
            />
          </div>
        ) : (
          <>
            <ExperienceProgress
              chapters={chapters}
              activeChapterId={activeChapterId}
              scrollPercent={scrollPercent}
              recipientName={surprise.recipientName}
              language={language}
            />

            <main className={styles.storyFlow}>
              <section
                id="chapter-celebration"
                className={styles.celebrationHero}
                aria-labelledby="celebration-title"
              >
                <PolaroidCard
                  tilt="left"
                  tapeColor="pink"
                  tint="butter"
                  caption={copy.celebrationCaption}
                  className={styles.celebrationPolaroid}
                >
                  <div className={styles.heroBadges}>
                    <Badge tone="pink">{copy.badgeLabel}</Badge>
                    <Badge tone="lavender">{relationLabel}</Badge>
                    {surpriseDate && (
                      <Badge tone="butter">
                        <Calendar size={13} />
                        <span>{formatCelebrationDate(surpriseDate, language)}</span>
                      </Badge>
                    )}
                  </div>
                  <h1 id="celebration-title" className={styles.celebrationTitle}>
                    {surprise.title}
                  </h1>
                  <p className={styles.celebrationSub}>{strings.scrollHint}</p>
                </PolaroidCard>
              </section>

              <PhotoGallerySection
                id="chapter-photos"
                introNote={parsedContent.galleryIntroNote}
                photos={parsedContent.photos}
                language={language}
              />

              <TimelineSection
                id="chapter-timeline"
                moments={parsedContent.moments}
                language={language}
              />

              <InsideJokesSection
                id="chapter-jokes"
                jokes={parsedContent.jokes}
                language={language}
              />

              <FriendshipQuizSection
                id="chapter-quiz"
                facts={parsedContent.facts}
                appreciationNote={parsedContent.appreciationNote}
                questions={parsedContent.questions}
                language={language}
              />

              <DedicatedSongSection
                id="chapter-song"
                songTitle={parsedContent.songTitle}
                artist={parsedContent.songArtist}
                coverUrl={parsedContent.songCoverUrl}
                musicUrl={parsedContent.songUrl}
                dedicationNote={parsedContent.songNote}
                language={language}
              />

              <PersonalMessageSection
                id="chapter-message"
                recipientName={surprise.recipientName}
                badgeLabel={copy.messageBadge}
                message={surprise.personalIntro}
                language={language}
              />

              <SecretLetterReveal
                id="chapter-secret"
                recipientName={surprise.recipientName}
                unlockPrompt={parsedContent.unlockPrompt}
                secretMessage={parsedContent.secretMessage}
                senderSignature={parsedContent.senderSignature}
                language={language}
              />

              <FinalCelebrationSection
                id="chapter-finale"
                recipientName={surprise.recipientName}
                relationship={surprise.relationship}
                occasion={occasion}
                customOccasion={surprise.customOccasion}
                language={language}
                finalMessage={surprise.finalMessage}
                onRestart={handleRestart}
              />
            </main>
          </>
        )}
      </div>
    </div>
  );
}
