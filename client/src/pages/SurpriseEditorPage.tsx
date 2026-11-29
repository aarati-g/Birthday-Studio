import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  HeartHandshake,
  Laugh,
  Lock,
  Music,
  Play,
  Plus,
  Quote,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { ApiClientError } from '../services/apiClient';
import * as surprisesApi from '../services/surprisesApi';
import {
  OCCASIONS,
  RELATIONSHIPS,
  SURPRISE_LANGUAGES,
  type Occasion,
  type Relationship,
  type SectionKey,
  type StorageStatus,
  type SurpriseDetail,
  type SurpriseLanguage,
  type SurpriseSection,
  type ThemeKey,
} from '../types/api';
import {
  inferMusicProvider,
  isSafeHttpUrl,
  validateSongUrl,
  type MusicProviderChoice,
} from '../utils/musicEmbed';
import { getOccasionBadgeLabel } from '../utils/occasionCopy';
import {
  getDefaultThemeForRelationship,
  resolveSurpriseTheme,
} from '../utils/themeConfig';
import { AiAssistantPanel } from '../components/ai/AiAssistantPanel';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { InputField, SelectField, TextareaField } from '../components/ui/FormFields';
import { ErrorBanner, LoadingState } from '../components/ui/StateFeedback';
import { ThemePicker } from '../components/ui/ThemePicker';
import styles from './SurpriseEditorPage.module.css';

import type {
  InsideJokeItem,
  PhotoMemoryItem,
  TimelineMomentItem,
  TriviaQuestionItem,
} from '../types/experience';

type EditorStepId = 'details' | SectionKey;

type MomentItem = TimelineMomentItem;
type JokeItem = InsideJokeItem;
type QuestionItem = TriviaQuestionItem;

const STEP_META: ReadonlyArray<{
  id: EditorStepId;
  label: string;
  shortLabel: string;
}> = [
  { id: 'details', label: 'Surprise Details', shortLabel: 'Details' },
  { id: 'photo_memories', label: 'Photo Memories', shortLabel: 'Photos' },
  { id: 'captions_moments', label: 'Timeline & Moments', shortLabel: 'Moments' },
  { id: 'inside_jokes', label: 'Inside Jokes', shortLabel: 'Jokes' },
  { id: 'friendship_facts', label: 'Facts & Quiz', shortLabel: 'Quiz' },
  { id: 'dedicated_song', label: 'Dedicated Song', shortLabel: 'Song' },
  { id: 'secret_message', label: 'Secret Letter', shortLabel: 'Letter' },
];

function stepIcon(id: EditorStepId) {
  switch (id) {
    case 'details':
      return <Sparkles size={16} />;
    case 'photo_memories':
      return <Camera size={16} />;
    case 'captions_moments':
      return <Quote size={16} />;
    case 'inside_jokes':
      return <Laugh size={16} />;
    case 'friendship_facts':
      return <HeartHandshake size={16} />;
    case 'dedicated_song':
      return <Music size={16} />;
    case 'secret_message':
      return <Lock size={16} />;
  }
}

function makeItemId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `item-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function SurpriseEditorPage() {
  const { id } = useParams<{ id: string }>();

  const [surprise, setSurprise] = useState<SurpriseDetail | null>(null);
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [activeStep, setActiveStep] = useState<EditorStepId>('details');

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const [uploadCheckMessage, setUploadCheckMessage] = useState('');
  const [uploadCheckIsError, setUploadCheckIsError] = useState(false);
  const [isCheckingUpload, setIsCheckingUpload] = useState(false);
  const [isManualTheme, setIsManualTheme] = useState(false);

  const autosaveTimersRef = useRef<Map<string, number>>(new Map());
  const pendingSavesRef = useRef<Map<string, () => Promise<void>>>(new Map());

  const fetchEditorData = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setLoadError('');
    try {
      const res = await surprisesApi.getSurprise(id);
      setSurprise(res.surprise);
      setStorage(res.storage);
      const resolvedTheme = resolveSurpriseTheme(
        res.surprise.themePreset,
        res.surprise.relationship
      );
      setIsManualTheme(
        resolvedTheme.key !== getDefaultThemeForRelationship(res.surprise.relationship)
      );
    } catch (err) {
      if (err instanceof ApiClientError) {
        setLoadError(err.message);
      } else {
        setLoadError('Could not load this surprise project.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEditorData();
    const timers = autosaveTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, [fetchEditorData]);

  const scheduleAutosave = useCallback((scope: string, fn: () => Promise<void>) => {
    const existingTimer = autosaveTimersRef.current.get(scope);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
    }
    pendingSavesRef.current.set(scope, fn);
    setSaveState('saving');
    setSaveError('');
    const timer = window.setTimeout(async () => {
      autosaveTimersRef.current.delete(scope);
      const task = pendingSavesRef.current.get(scope);
      pendingSavesRef.current.delete(scope);
      if (!task) return;
      try {
        await task();
        if (pendingSavesRef.current.size === 0) {
          setSaveState('saved');
        }
      } catch (err) {
        setSaveState('error');
        if (err instanceof ApiClientError) {
          setSaveError(err.message);
        } else {
          setSaveError('Autosave failed. Please check your input.');
        }
      }
    }, 550);
    autosaveTimersRef.current.set(scope, timer);
  }, []);

  const flushPendingSaves = useCallback(async () => {
    const entries = Array.from(pendingSavesRef.current.entries());
    for (const [scope] of entries) {
      const timer = autosaveTimersRef.current.get(scope);
      if (timer) {
        window.clearTimeout(timer);
        autosaveTimersRef.current.delete(scope);
      }
    }
    for (const [scope, task] of entries) {
      pendingSavesRef.current.delete(scope);
      await task();
    }
  }, []);

  const currentSection: SurpriseSection | undefined = useMemo(() => {
    if (!surprise || activeStep === 'details') return undefined;
    return surprise.sections.find((s) => s.sectionKey === activeStep);
  }, [surprise, activeStep]);

  function updateDetailsFields(patch: Partial<SurpriseDetail>) {
    if (!surprise || !id) return;
    const next: SurpriseDetail = {
      ...surprise,
      ...patch,
      ...('surpriseDate' in patch
        ? { birthdayDate: typeof patch.surpriseDate === 'string' ? patch.surpriseDate : '' }
        : {}),
    };
    setSurprise(next);

    if (
      next.title.trim().length < 2 ||
      !next.recipientName.trim() ||
      next.personalIntro.trim().length < 10
    ) {
      return;
    }

    scheduleAutosave('details', async () => {
      await surprisesApi.updateSurprise(id, {
        title: next.title,
        recipientName: next.recipientName,
        relationship: next.relationship,
        customRelationship:
          next.relationship === 'Custom' || next.relationship === 'Other'
            ? next.customRelationship?.trim() || null
            : null,
        occasion: next.occasion,
        customOccasion:
          next.occasion === 'Custom Occasion'
            ? next.customOccasion?.trim() || null
            : null,
        language: next.language,
        surpriseDate: next.surpriseDate?.trim() || null,
        personalIntro: next.personalIntro,
        finalMessage: next.finalMessage?.trim() || null,
        themePreset: next.themePreset,
      });
    });
  }

  function updateDetailsField<
    K extends
      | 'title'
      | 'recipientName'
      | 'relationship'
      | 'customRelationship'
      | 'occasion'
      | 'customOccasion'
      | 'language'
      | 'surpriseDate'
      | 'personalIntro'
      | 'finalMessage'
      | 'themePreset',
  >(field: K, value: SurpriseDetail[K]) {
    updateDetailsFields({ [field]: value } as Partial<SurpriseDetail>);
  }

  function updateSectionContent(
    sectionKey: SectionKey,
    content: Record<string, unknown>,
    isCompleted?: boolean
  ) {
    if (!surprise || !id) return;
    const existing = surprise.sections.find((s) => s.sectionKey === sectionKey);
    if (!existing) return;

    const nextCompleted = isCompleted !== undefined ? isCompleted : existing.isCompleted;
    const nextSections = surprise.sections.map((s) =>
      s.sectionKey === sectionKey ? { ...s, content, isCompleted: nextCompleted } : s
    );
    const completedCount = nextSections.filter((s) => s.isCompleted).length;

    setSurprise({
      ...surprise,
      sections: nextSections,
      completedSections: completedCount,
    });

    scheduleAutosave(sectionKey, async () => {
      await surprisesApi.updateSurpriseSection(id, sectionKey, {
        content,
        isCompleted: nextCompleted,
      });
    });
  }

  async function handleTogglePublish() {
    if (!surprise || !id) return;
    const nextStatus = surprise.status === 'published' ? 'draft' : 'published';
    setSaveState('saving');
    setSaveError('');
    try {
      await flushPendingSaves();
      const res = await surprisesApi.updateSurprise(id, { status: nextStatus });
      setSurprise(res.surprise);
      setSaveState('saved');
    } catch (err) {
      setSaveState('error');
      setSaveError(
        err instanceof ApiClientError ? err.message : 'Unable to update publish status.'
      );
    }
  }

  async function handleCopyPrivateLink() {
    if (!surprise) return;
    const url = `${window.location.origin}/s/${surprise.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setSaveError(`Share link: ${url}`);
    }
  }

  async function handleValidateAndPresignFile(file: File | undefined) {
    if (!file || !id) return;
    setUploadCheckMessage('');
    setUploadCheckIsError(false);

    const allowed = storage?.allowedMimeTypes ?? [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];
    const maxBytes = storage?.maxSizeBytes ?? 5 * 1024 * 1024;

    if (!allowed.includes(file.type)) {
      setUploadCheckIsError(true);
      setUploadCheckMessage(
        `Unsupported file type (${file.type || 'unknown'}). Please choose JPEG, PNG, or WebP.`
      );
      return;
    }

    if (file.size <= 0 || file.size > maxBytes) {
      setUploadCheckIsError(true);
      setUploadCheckMessage(
        `File exceeds the ${(maxBytes / (1024 * 1024)).toFixed(0)} MB upload limit.`
      );
      return;
    }

    setIsCheckingUpload(true);
    try {
      const { asset } = await surprisesApi.uploadSurpriseMedia(id, file);

      const photoSec = surprise?.sections.find((s) => s.sectionKey === 'photo_memories');
      const currentPhotos = Array.isArray(photoSec?.content?.photos)
        ? (photoSec.content.photos as PhotoMemoryItem[])
        : [];
      const nextContent = {
        ...(photoSec?.content ?? {}),
        photos: [
          ...currentPhotos,
          {
            id: asset.id,
            assetId: asset.id,
            url: asset.url,
            caption: '',
            dateLabel: '',
          },
        ],
      };

      // Persist section immediately so refreshing the page preserves the uploaded photo
      await surprisesApi.updateSurpriseSection(id, 'photo_memories', {
        content: nextContent,
        isCompleted: photoSec?.isCompleted ?? true,
      });

      if (surprise) {
        const nextSections = surprise.sections.map((s) =>
          s.sectionKey === 'photo_memories'
            ? { ...s, content: nextContent, isCompleted: photoSec?.isCompleted ?? true }
            : s
        );
        setSurprise({
          ...surprise,
          sections: nextSections,
          completedSections: nextSections.filter((s) => s.isCompleted).length,
        });
      }

      setSaveState('saved');
      setUploadCheckIsError(false);
      setUploadCheckMessage(`Uploaded "${file.name}" to Cloudinary and saved to your surprise!`);
    } catch (err) {
      setUploadCheckIsError(true);
      setUploadCheckMessage(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Could not upload this image.'
      );
    } finally {
      setIsCheckingUpload(false);
    }
  }

  if (isLoading) {
    return <LoadingState message="Opening surprise editor..." />;
  }

  if (loadError || !surprise) {
    return (
      <div className={styles.page}>
        <Link to="/dashboard" className={styles.backLink}>
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </Link>
        <ErrorBanner
          message={loadError || 'Surprise not found.'}
          action={
            <Button variant="ghost" size="sm" onClick={fetchEditorData}>
              Retry
            </Button>
          }
        />
      </div>
    );
  }

  const isPublished = surprise.status === 'published';

  return (
    <div className={`${styles.page} reveal-up`}>
      <header className={styles.topBar}>
        <div className={styles.topLeft}>
          <Link to="/dashboard" className={styles.backLink}>
            <ArrowLeft size={16} />
            <span>Dashboard</span>
          </Link>
          <div className={styles.titleCluster}>
            <h1 className={styles.editorTitle}>{surprise.title}</h1>
            <Badge tone={isPublished ? 'mint' : 'butter'}>
              {isPublished ? 'Published' : 'Draft'}
            </Badge>
            <Badge tone="pink">
              {getOccasionBadgeLabel(surprise.occasion, surprise.customOccasion)}
            </Badge>
            <span className={styles.saveBadge} aria-live="polite">
              {saveState === 'saving'
                ? 'Saving...'
                : saveState === 'saved'
                  ? 'All changes saved'
                  : saveState === 'error'
                    ? 'Save error'
                    : `${surprise.completedSections}/${surprise.totalSections} steps ready`}
            </span>
          </div>
        </div>

        <div className={styles.topActions}>
          {isPublished && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopyPrivateLink}
              icon={copiedLink ? <Check size={15} /> : <Copy size={15} />}
            >
              {copiedLink ? 'Link Copied' : 'Copy Private Link'}
            </Button>
          )}
          <Link to={`/surprises/${surprise.id}/preview`}>
            <Button variant="butter" size="sm" icon={<Eye size={15} />}>
              Preview
            </Button>
          </Link>
          <Button
            variant={isPublished ? 'secondary' : 'primary'}
            size="sm"
            onClick={handleTogglePublish}
          >
            {isPublished ? 'Switch to Draft' : 'Publish Surprise'}
          </Button>
        </div>
      </header>

      {saveError && <ErrorBanner message={saveError} />}

      <div className={styles.workspace}>
        <nav className={styles.stepRail} aria-label="Surprise editor steps">
          {STEP_META.map((step, idx) => {
            const sec = surprise.sections.find((s) => s.sectionKey === step.id);
            const isActive = activeStep === step.id;
            const isReady = step.id === 'details' ? true : Boolean(sec?.isCompleted);

            return (
              <button
                key={step.id}
                type="button"
                className={`${styles.stepButton} ${isActive ? styles.stepButtonActive : ''}`}
                onClick={() => setActiveStep(step.id)}
              >
                <span className={styles.stepIcon}>{stepIcon(step.id)}</span>
                <span className={styles.stepLabelWrap}>
                  <span className={styles.stepIndex}>Step {idx + 1}</span>
                  <span className={styles.stepLabel}>{step.label}</span>
                </span>
                {sec && isReady && (
                  <CheckCircle2
                    size={16}
                    className={styles.readyCheck}
                    aria-label="Marked ready"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <section className={styles.panel}>
          {activeStep === 'details' && (
            <div className={styles.panelInner}>
              <div className={styles.panelHeader}>
                <div>
                  <h2 className={styles.panelTitle}>Surprise Details</h2>
                  <p className={styles.panelDesc}>
                    Update the recipient details, occasion, and opening message. Edits
                    autosave automatically.
                  </p>
                </div>
              </div>

              <div className={styles.formStack}>
                <InputField
                  id="edit-title"
                  label="Surprise title"
                  value={surprise.title}
                  onChange={(e) => updateDetailsField('title', e.target.value)}
                  maxLength={120}
                />
                <div className={styles.twoCol}>
                  <InputField
                    id="edit-recipient"
                    label="Recipient's name"
                    value={surprise.recipientName}
                    onChange={(e) => updateDetailsField('recipientName', e.target.value)}
                    maxLength={80}
                  />
                  <SelectField
                    id="edit-relationship"
                    label="Relationship"
                    value={surprise.relationship}
                    onChange={(e) => {
                      const nextRel = e.target.value as Relationship;
                      if (!isManualTheme) {
                        updateDetailsFields({
                          relationship: nextRel,
                          themePreset: getDefaultThemeForRelationship(nextRel),
                        });
                      } else {
                        updateDetailsField('relationship', nextRel);
                      }
                    }}
                    options={RELATIONSHIPS.map((rel) => ({ value: rel, label: rel }))}
                  />
                </div>
                {(surprise.relationship === 'Custom' || surprise.relationship === 'Other') && (
                  <InputField
                    id="edit-custom-relationship"
                    label="Custom relationship label"
                    placeholder="e.g. Mentor, Grandmother, Soul Sister"
                    value={surprise.customRelationship ?? ''}
                    onChange={(e) =>
                      updateDetailsField('customRelationship', e.target.value || null)
                    }
                    maxLength={60}
                  />
                )}
                <div className={styles.twoCol}>
                  <SelectField
                    id="edit-occasion"
                    label="Surprise type / occasion"
                    value={surprise.occasion ?? 'Just Because'}
                    onChange={(e) =>
                      updateDetailsField('occasion', e.target.value as Occasion)
                    }
                    options={OCCASIONS.map((occ) => ({ value: occ, label: occ }))}
                  />
                  <SelectField
                    id="edit-language"
                    label="Experience language"
                    value={surprise.language ?? 'en'}
                    onChange={(e) =>
                      updateDetailsField('language', e.target.value as SurpriseLanguage)
                    }
                    options={SURPRISE_LANGUAGES.map((lang) => ({
                      value: lang,
                      label: lang === 'hi' ? 'हिंदी (Hindi)' : 'English',
                    }))}
                    hint="Updates recipient headings, buttons, and default AI language."
                  />
                </div>
                <InputField
                  id="edit-date"
                  label="Surprise date (optional)"
                  type="date"
                  value={surprise.surpriseDate ?? surprise.birthdayDate ?? ''}
                  onChange={(e) =>
                    updateDetailsField('surpriseDate', e.target.value || null)
                  }
                  hint="Optional — leave blank for anytime surprises."
                />
                {surprise.occasion === 'Custom Occasion' && (
                  <InputField
                    id="edit-custom-occasion"
                    label="Custom occasion name"
                    placeholder="e.g. Graduation, Housewarming"
                    value={surprise.customOccasion ?? ''}
                    onChange={(e) =>
                      updateDetailsField('customOccasion', e.target.value || null)
                    }
                    maxLength={60}
                  />
                )}
                <ThemePicker
                  relationship={surprise.relationship}
                  selectedTheme={
                    resolveSurpriseTheme(surprise.themePreset, surprise.relationship).key
                  }
                  language={surprise.language ?? 'en'}
                  isManualOverride={isManualTheme}
                  onSelectTheme={(themeKey: ThemeKey) => {
                    setIsManualTheme(true);
                    updateDetailsField('themePreset', themeKey);
                  }}
                  onResetToSuggested={() => {
                    setIsManualTheme(false);
                    updateDetailsField(
                      'themePreset',
                      getDefaultThemeForRelationship(surprise.relationship)
                    );
                  }}
                />
                <TextareaField
                  id="edit-intro"
                  label="Personal introduction"
                  value={surprise.personalIntro}
                  onChange={(e) => updateDetailsField('personalIntro', e.target.value)}
                  maxLength={2000}
                />

                <AiAssistantPanel
                  categories={['occasion_wishes', 'shayari_poetry', 'friendship_messages']}
                  defaultCategory="occasion_wishes"
                  recipientName={surprise.recipientName}
                  relationship={surprise.relationship}
                  customRelationship={surprise.customRelationship}
                  occasion={surprise.occasion}
                  customOccasion={surprise.customOccasion}
                  defaultLanguage={surprise.language ?? 'en'}
                  insertLabel="Use as Personal Intro"
                  onInsert={(text) => updateDetailsField('personalIntro', text)}
                />
              </div>
            </div>
          )}

          {currentSection && activeStep === 'photo_memories' && (
            <PhotoMemoriesEditor
              surpriseId={surprise.id}
              section={currentSection}
              recipientName={surprise.recipientName}
              relationship={surprise.relationship}
              customRelationship={surprise.customRelationship}
              occasion={surprise.occasion}
              customOccasion={surprise.customOccasion}
              language={surprise.language ?? 'en'}
              storage={storage}
              isCheckingUpload={isCheckingUpload}
              uploadCheckMessage={uploadCheckMessage}
              uploadCheckIsError={uploadCheckIsError}
              onSelectFile={handleValidateAndPresignFile}
              onUpdate={(content, isCompleted) =>
                updateSectionContent('photo_memories', content, isCompleted)
              }
            />
          )}

          {currentSection && activeStep === 'captions_moments' && (
            <MomentsEditor
              section={currentSection}
              recipientName={surprise.recipientName}
              relationship={surprise.relationship}
              customRelationship={surprise.customRelationship}
              occasion={surprise.occasion}
              customOccasion={surprise.customOccasion}
              language={surprise.language ?? 'en'}
              onUpdate={(content, isCompleted) =>
                updateSectionContent('captions_moments', content, isCompleted)
              }
            />
          )}

          {currentSection && activeStep === 'inside_jokes' && (
            <JokesEditor
              section={currentSection}
              recipientName={surprise.recipientName}
              relationship={surprise.relationship}
              customRelationship={surprise.customRelationship}
              occasion={surprise.occasion}
              customOccasion={surprise.customOccasion}
              language={surprise.language ?? 'en'}
              onUpdate={(content, isCompleted) =>
                updateSectionContent('inside_jokes', content, isCompleted)
              }
            />
          )}

          {currentSection && activeStep === 'friendship_facts' && (
            <QuestionsEditor
              section={currentSection}
              recipientName={surprise.recipientName}
              relationship={surprise.relationship}
              customRelationship={surprise.customRelationship}
              occasion={surprise.occasion}
              customOccasion={surprise.customOccasion}
              language={surprise.language ?? 'en'}
              onUpdate={(content, isCompleted) =>
                updateSectionContent('friendship_facts', content, isCompleted)
              }
            />
          )}

          {currentSection && activeStep === 'dedicated_song' && (
            <DedicatedSongEditor
              section={currentSection}
              recipientName={surprise.recipientName}
              relationship={surprise.relationship}
              customRelationship={surprise.customRelationship}
              occasion={surprise.occasion}
              customOccasion={surprise.customOccasion}
              language={surprise.language ?? 'en'}
              onUpdate={(content, isCompleted) =>
                updateSectionContent('dedicated_song', content, isCompleted)
              }
            />
          )}

          {currentSection && activeStep === 'secret_message' && (
            <div className={styles.panelInner}>
              <div className={styles.panelHeader}>
                <div>
                  <h2 className={styles.panelTitle}>{currentSection.title}</h2>
                  <p className={styles.panelDesc}>
                    Write a sealed secret letter they unlock at the very end of their
                    surprise.
                  </p>
                </div>
                <Button
                  variant={currentSection.isCompleted ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() =>
                    updateSectionContent(
                      'secret_message',
                      currentSection.content,
                      !currentSection.isCompleted
                    )
                  }
                >
                  {currentSection.isCompleted ? 'Step Ready ✓' : 'Mark Step Ready'}
                </Button>
              </div>

              <div className={styles.formStack}>
                <InputField
                  id="secret-prompt"
                  label="Envelope label"
                  placeholder="e.g. One last thing, just for you..."
                  value={String(currentSection.content.unlockPrompt ?? '')}
                  onChange={(e) =>
                    updateSectionContent('secret_message', {
                      ...currentSection.content,
                      unlockPrompt: e.target.value,
                    })
                  }
                />
                <TextareaField
                  id="secret-body"
                  label="Secret message"
                  placeholder="Write everything you want them to hold onto forever..."
                  value={String(currentSection.content.message ?? '')}
                  onChange={(e) =>
                    updateSectionContent('secret_message', {
                      ...currentSection.content,
                      message: e.target.value,
                    })
                  }
                />

                <AiAssistantPanel
                  categories={['occasion_wishes', 'shayari_poetry', 'friendship_messages']}
                  defaultCategory="occasion_wishes"
                  recipientName={surprise.recipientName}
                  relationship={surprise.relationship}
                  customRelationship={surprise.customRelationship}
                  occasion={surprise.occasion}
                  customOccasion={surprise.customOccasion}
                  defaultLanguage={surprise.language ?? 'en'}
                  insertLabel="Use in Secret Message"
                  onInsert={(text) =>
                    updateSectionContent('secret_message', {
                      ...currentSection.content,
                      message: text,
                    })
                  }
                />

                <InputField
                  id="secret-signature"
                  label="Signed by"
                  placeholder="e.g. With all my love, Alex"
                  value={String(currentSection.content.senderSignature ?? '')}
                  onChange={(e) =>
                    updateSectionContent('secret_message', {
                      ...currentSection.content,
                      senderSignature: e.target.value,
                    })
                  }
                />

                <div className={styles.finalSectionBox}>
                  <TextareaField
                    id="custom-final-message"
                    label="Custom final celebration message (optional)"
                    placeholder={
                      surprise.language === 'hi'
                        ? 'उदा. हर ख़ुशी आपके कदम चूमे। आप हमारे लिए सबसे ख़ास हैं ❤️'
                        : 'Optional: write a custom closing note for the final screen, or leave blank for the automatic occasion & language message...'
                    }
                    value={surprise.finalMessage ?? ''}
                    onChange={(e) =>
                      updateDetailsField('finalMessage', e.target.value || null)
                    }
                    hint="Your custom closing text is never overwritten by occasion defaults."
                    maxLength={1500}
                  />
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function PhotoMemoriesEditor({
  surpriseId,
  section,
  recipientName,
  relationship,
  customRelationship,
  occasion,
  customOccasion,
  language,
  storage,
  isCheckingUpload,
  uploadCheckMessage,
  uploadCheckIsError,
  onSelectFile,
  onUpdate,
}: {
  surpriseId: string;
  section: SurpriseSection;
  recipientName: string;
  relationship: Relationship;
  customRelationship?: string | null;
  occasion: Occasion;
  customOccasion?: string | null;
  language: SurpriseLanguage;
  storage: StorageStatus | null;
  isCheckingUpload: boolean;
  uploadCheckMessage: string;
  uploadCheckIsError: boolean;
  onSelectFile: (file: File | undefined) => void;
  onUpdate: (content: Record<string, unknown>, isCompleted?: boolean) => void;
}) {
  const photos = Array.isArray(section.content.photos)
    ? (section.content.photos as PhotoMemoryItem[])
    : [];

  function savePhotos(nextPhotos: PhotoMemoryItem[]) {
    onUpdate({ ...section.content, photos: nextPhotos });
  }

  return (
    <div className={styles.panelInner}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.panelTitle}>{section.title}</h2>
          <p className={styles.panelDesc}>
            Upload cloud photos or add hosted memory photo URLs with captions for the
            Polaroid gallery.
          </p>
        </div>
        <div className={styles.headerButtons}>
          <Button
            variant={section.isCompleted ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onUpdate(section.content, !section.isCompleted)}
          >
            {section.isCompleted ? 'Step Ready ✓' : 'Mark Step Ready'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={15} />}
            onClick={() =>
              savePhotos([
                ...photos,
                { id: makeItemId(), url: '', caption: '', dateLabel: '' },
              ])
            }
          >
            Add Photo URL
          </Button>
        </div>
      </div>

      <TextareaField
        id="photo-intro-note"
        label="Gallery intro note / featured caption"
        placeholder="e.g. A few snapshots from our favorite adventures together..."
        value={String(section.content.introNote ?? '')}
        onChange={(e) =>
          onUpdate({
            ...section.content,
            introNote: e.target.value,
          })
        }
      />

      <AiAssistantPanel
        categories={['photo_captions', 'shayari_poetry']}
        defaultCategory="photo_captions"
        recipientName={recipientName}
        relationship={relationship}
        customRelationship={customRelationship}
        occasion={occasion}
        customOccasion={customOccasion}
        defaultLanguage={language}
        insertLabel="Apply Caption"
        onInsert={(text) => {
          const emptyPhoto = photos.find((p) => !p.caption.trim());
          if (emptyPhoto) {
            savePhotos(
              photos.map((p) => (p.id === emptyPhoto.id ? { ...p, caption: text } : p))
            );
          } else {
            onUpdate({
              ...section.content,
              introNote: text,
            });
          }
        }}
      />

      <div className={styles.storageBox}>
        <div className={styles.storageHeader}>
          <UploadCloud size={20} />
          <div>
            <h3>Cloud Photo Storage</h3>
            <p>
              Provider status:{' '}
              <strong>
                {storage?.configured
                  ? `${storage.provider} connected`
                  : 'Waiting for cloud storage env configuration'}
              </strong>{' '}
              (JPEG, PNG, WebP up to{' '}
              {((storage?.maxSizeBytes ?? 5 * 1024 * 1024) / (1024 * 1024)).toFixed(0)}{' '}
              MB).
            </p>
          </div>
        </div>

        <label className={styles.fileDrop}>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={isCheckingUpload}
            onChange={(e) => {
              const file = e.target.files?.[0];
              onSelectFile(file);
              e.target.value = '';
            }}
          />
          <span>
            {isCheckingUpload
              ? 'Uploading / validating image...'
              : 'Select an image to upload or validate cloud presign'}
          </span>
        </label>

        {uploadCheckMessage && (
          <p
            className={uploadCheckIsError ? styles.uploadError : styles.uploadSuccess}
            role={uploadCheckIsError ? 'alert' : 'status'}
          >
            {uploadCheckMessage}
          </p>
        )}
      </div>

      {photos.length > 0 && (
        <div className={styles.cardList}>
          {photos.map((photo, idx) => (
            <div key={photo.id} className={styles.itemCard}>
              <div className={styles.itemHeader}>
                <Badge tone="pink">Photo #{idx + 1}</Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={14} />}
                  onClick={() => {
                    if (photo.assetId) {
                      surprisesApi.deleteSurpriseMedia(surpriseId, photo.assetId).catch(() => {});
                    }
                    savePhotos(photos.filter((item) => item.id !== photo.id));
                  }}
                >
                  Remove
                </Button>
              </div>
              {photo.url && (
                <div className={styles.photoThumbWrap}>
                  <img
                    src={photo.url}
                    alt={photo.caption || `Uploaded memory ${idx + 1}`}
                    className={styles.photoThumb}
                  />
                </div>
              )}
              <InputField
                id={`photo-url-${photo.id}`}
                label="Image URL"
                type="url"
                placeholder="https://..."
                value={photo.url}
                onChange={(e) =>
                  savePhotos(
                    photos.map((item) =>
                      item.id === photo.id ? { ...item, url: e.target.value } : item
                    )
                  )
                }
              />
              <div className={styles.twoCol}>
                <InputField
                  id={`photo-caption-${photo.id}`}
                  label="Polaroid caption"
                  placeholder="e.g. Golden hour by the pier"
                  value={photo.caption}
                  onChange={(e) =>
                    savePhotos(
                      photos.map((item) =>
                        item.id === photo.id ? { ...item, caption: e.target.value } : item
                      )
                    )
                  }
                />
                <InputField
                  id={`photo-date-${photo.id}`}
                  label="Date label (optional)"
                  placeholder="e.g. Oct 2025"
                  value={photo.dateLabel ?? ''}
                  onChange={(e) =>
                    savePhotos(
                      photos.map((item) =>
                        item.id === photo.id
                          ? { ...item, dateLabel: e.target.value }
                          : item
                      )
                    )
                  }
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MomentsEditor({
  section,
  recipientName,
  relationship,
  customRelationship,
  occasion,
  customOccasion,
  language,
  onUpdate,
}: {
  section: SurpriseSection;
  recipientName: string;
  relationship: Relationship;
  customRelationship?: string | null;
  occasion: Occasion;
  customOccasion?: string | null;
  language: SurpriseLanguage;
  onUpdate: (content: Record<string, unknown>, isCompleted?: boolean) => void;
}) {
  const moments = Array.isArray(section.content.moments)
    ? (section.content.moments as MomentItem[])
    : [];

  function saveMoments(nextMoments: MomentItem[]) {
    onUpdate({ ...section.content, moments: nextMoments });
  }

  return (
    <div className={styles.panelInner}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.panelTitle}>{section.title}</h2>
          <p className={styles.panelDesc}>
            Highlight unforgettable dates, trips, or milestones.
          </p>
        </div>
        <div className={styles.headerButtons}>
          <Button
            variant={section.isCompleted ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onUpdate(section.content, !section.isCompleted)}
          >
            {section.isCompleted ? 'Step Ready ✓' : 'Mark Step Ready'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={15} />}
            onClick={() =>
              saveMoments([
                ...moments,
                { id: makeItemId(), title: '', dateLabel: '', caption: '' },
              ])
            }
          >
            Add Moment
          </Button>
        </div>
      </div>

      <AiAssistantPanel
        categories={['photo_captions', 'shayari_poetry', 'friendship_messages']}
        defaultCategory="photo_captions"
        recipientName={recipientName}
        relationship={relationship}
        customRelationship={customRelationship}
        occasion={occasion}
        customOccasion={customOccasion}
        defaultLanguage={language}
        insertLabel="Add as New Moment"
        onInsert={(text) => {
          const emptyMoment = moments.find((m) => !m.caption.trim());
          if (emptyMoment) {
            saveMoments(
              moments.map((m) =>
                m.id === emptyMoment.id ? { ...m, caption: text } : m
              )
            );
          } else {
            saveMoments([
              ...moments,
              {
                id: makeItemId(),
                title: 'Favorite Memory',
                dateLabel: '',
                caption: text,
              },
            ]);
          }
        }}
      />

      {moments.length === 0 ? (
        <p className={styles.emptyMini}>
          No moments added yet. Click &ldquo;Add Moment&rdquo; or use AI Captions above
          to capture your first story.
        </p>
      ) : (
        <div className={styles.cardList}>
          {moments.map((moment, idx) => (
            <div key={moment.id} className={styles.itemCard}>
              <div className={styles.itemHeader}>
                <Badge tone="pink">Moment #{idx + 1}</Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={14} />}
                  onClick={() =>
                    saveMoments(moments.filter((item) => item.id !== moment.id))
                  }
                >
                  Remove
                </Button>
              </div>
              <div className={styles.twoCol}>
                <InputField
                  id={`moment-title-${moment.id}`}
                  label="Moment title"
                  placeholder="e.g. Late-night diner pancakes"
                  value={moment.title}
                  onChange={(e) =>
                    saveMoments(
                      moments.map((item) =>
                        item.id === moment.id ? { ...item, title: e.target.value } : item
                      )
                    )
                  }
                />
                <InputField
                  id={`moment-date-${moment.id}`}
                  label="When was this?"
                  placeholder="e.g. Summer 2024"
                  value={moment.dateLabel}
                  onChange={(e) =>
                    saveMoments(
                      moments.map((item) =>
                        item.id === moment.id
                          ? { ...item, dateLabel: e.target.value }
                          : item
                      )
                    )
                  }
                />
              </div>
              <InputField
                id={`moment-photo-${moment.id}`}
                label="Associated photo URL (optional)"
                type="url"
                placeholder="https://..."
                value={moment.photoUrl ?? ''}
                onChange={(e) =>
                  saveMoments(
                    moments.map((item) =>
                      item.id === moment.id
                        ? { ...item, photoUrl: e.target.value }
                        : item
                    )
                  )
                }
              />
              <TextareaField
                id={`moment-caption-${moment.id}`}
                label="Story / caption"
                placeholder="Describe why this moment still makes you smile..."
                value={moment.caption}
                onChange={(e) =>
                  saveMoments(
                    moments.map((item) =>
                      item.id === moment.id ? { ...item, caption: e.target.value } : item
                    )
                  )
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function JokesEditor({
  section,
  recipientName,
  relationship,
  customRelationship,
  occasion,
  customOccasion,
  language,
  onUpdate,
}: {
  section: SurpriseSection;
  recipientName: string;
  relationship: Relationship;
  customRelationship?: string | null;
  occasion: Occasion;
  customOccasion?: string | null;
  language: SurpriseLanguage;
  onUpdate: (content: Record<string, unknown>, isCompleted?: boolean) => void;
}) {
  const jokes = Array.isArray(section.content.jokes)
    ? (section.content.jokes as JokeItem[])
    : [];

  function saveJokes(nextJokes: JokeItem[]) {
    onUpdate({ ...section.content, jokes: nextJokes });
  }

  return (
    <div className={styles.panelInner}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.panelTitle}>{section.title}</h2>
          <p className={styles.panelDesc}>
            Collect the legendary quotes, mishaps, and phrases only you two get.
          </p>
        </div>
        <div className={styles.headerButtons}>
          <Button
            variant={section.isCompleted ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onUpdate(section.content, !section.isCompleted)}
          >
            {section.isCompleted ? 'Step Ready ✓' : 'Mark Step Ready'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={15} />}
            onClick={() =>
              saveJokes([...jokes, { id: makeItemId(), punchline: '', backstory: '' }])
            }
          >
            Add Inside Joke
          </Button>
        </div>
      </div>

      <AiAssistantPanel
        categories={['inside_jokes']}
        defaultCategory="inside_jokes"
        recipientName={recipientName}
        relationship={relationship}
        customRelationship={customRelationship}
        occasion={occasion}
        customOccasion={customOccasion}
        defaultLanguage={language}
        insertLabel="Add as Inside Joke"
        onInsert={(text) => {
          const emptyJoke = jokes.find((j) => !j.punchline.trim());
          if (emptyJoke) {
            saveJokes(
              jokes.map((j) =>
                j.id === emptyJoke.id ? { ...j, punchline: text } : j
              )
            );
          } else {
            saveJokes([
              ...jokes,
              { id: makeItemId(), punchline: text, backstory: '' },
            ]);
          }
        }}
      />

      {jokes.length === 0 ? (
        <p className={styles.emptyMini}>
          No inside jokes yet. Click &ldquo;Add Inside Joke&rdquo; or use the AI writer
          above with your real memory.
        </p>
      ) : (
        <div className={styles.cardList}>
          {jokes.map((joke, idx) => (
            <div key={joke.id} className={styles.itemCard}>
              <div className={styles.itemHeader}>
                <Badge tone="butter">Inside Joke #{idx + 1}</Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={14} />}
                  onClick={() => saveJokes(jokes.filter((item) => item.id !== joke.id))}
                >
                  Remove
                </Button>
              </div>
              <div className={styles.twoCol}>
                <InputField
                  id={`joke-punch-${joke.id}`}
                  label="The quote or phrase"
                  placeholder='e.g. "Turn left into the cornfield"'
                  value={joke.punchline}
                  onChange={(e) =>
                    saveJokes(
                      jokes.map((item) =>
                        item.id === joke.id ? { ...item, punchline: e.target.value } : item
                      )
                    )
                  }
                />
                <InputField
                  id={`joke-nickname-${joke.id}`}
                  label="Nickname / tag (optional)"
                  placeholder="e.g. Captain GPS"
                  value={joke.nickname ?? ''}
                  onChange={(e) =>
                    saveJokes(
                      jokes.map((item) =>
                        item.id === joke.id ? { ...item, nickname: e.target.value } : item
                      )
                    )
                  }
                />
              </div>
              <TextareaField
                id={`joke-story-${joke.id}`}
                label="Backstory"
                placeholder="What happened that made this hilarious?"
                value={joke.backstory}
                onChange={(e) =>
                  saveJokes(
                    jokes.map((item) =>
                      item.id === joke.id ? { ...item, backstory: e.target.value } : item
                    )
                  )
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function QuestionsEditor({
  section,
  recipientName,
  relationship,
  customRelationship,
  occasion,
  customOccasion,
  language,
  onUpdate,
}: {
  section: SurpriseSection;
  recipientName: string;
  relationship: Relationship;
  customRelationship?: string | null;
  occasion: Occasion;
  customOccasion?: string | null;
  language: SurpriseLanguage;
  onUpdate: (content: Record<string, unknown>, isCompleted?: boolean) => void;
}) {
  const questions = Array.isArray(section.content.questions)
    ? (section.content.questions as QuestionItem[])
    : [];
  const facts = Array.isArray(section.content.facts)
    ? (section.content.facts as string[])
    : [];
  const appreciationNote = String(section.content.appreciationNote ?? '');

  function saveQuestions(nextQuestions: QuestionItem[]) {
    onUpdate({ ...section.content, questions: nextQuestions });
  }

  function saveFacts(nextFacts: string[]) {
    onUpdate({ ...section.content, facts: nextFacts });
  }

  return (
    <div className={styles.panelInner}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.panelTitle}>{section.title}</h2>
          <p className={styles.panelDesc}>
            Write an appreciation note and add playful trivia questions that reveal answers
            when tapped.
          </p>
        </div>
        <div className={styles.headerButtons}>
          <Button
            variant={section.isCompleted ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onUpdate(section.content, !section.isCompleted)}
          >
            {section.isCompleted ? 'Step Ready ✓' : 'Mark Step Ready'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={15} />}
            onClick={() =>
              saveQuestions([
                ...questions,
                { id: makeItemId(), question: '', answer: '', hint: '' },
              ])
            }
          >
            Add Question
          </Button>
        </div>
      </div>

      <TextareaField
        id="friendship-appreciation-note"
        label="Why they are special to you"
        placeholder="Write a heartfelt paragraph, appreciation note, or thank-you message..."
        value={appreciationNote}
        onChange={(e) =>
          onUpdate({ ...section.content, appreciationNote: e.target.value })
        }
      />

      <AiAssistantPanel
        categories={['friendship_messages', 'shayari_poetry']}
        defaultCategory="friendship_messages"
        recipientName={recipientName}
        relationship={relationship}
        customRelationship={customRelationship}
        occasion={occasion}
        customOccasion={customOccasion}
        defaultLanguage={language}
        insertLabel="Use as Appreciation Note"
        onInsert={(text) =>
          onUpdate({ ...section.content, appreciationNote: text })
        }
      />

      <div className={styles.itemCard}>
        <div className={styles.itemHeader}>
          <Badge tone="butter">Quick Friendship Facts ({facts.length})</Badge>
          <Button
            variant="ghost"
            size="sm"
            icon={<Plus size={14} />}
            onClick={() => saveFacts([...facts, ''])}
          >
            Add Fact
          </Button>
        </div>
        {facts.map((fact, idx) => (
          <div key={`fact-${idx}`} className={styles.itemHeader}>
            <div style={{ flex: 1 }}>
              <InputField
                id={`fact-input-${idx}`}
                label={`Fact #${idx + 1}`}
                placeholder="e.g. 7 years of never missing a birthday call"
                value={fact}
                onChange={(e) =>
                  saveFacts(facts.map((f, i) => (i === idx ? e.target.value : f)))
                }
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 size={14} />}
              onClick={() => saveFacts(facts.filter((_, i) => i !== idx))}
            >
              Remove
            </Button>
          </div>
        ))}
      </div>

      {questions.length === 0 ? (
        <p className={styles.emptyMini}>
          No trivia questions added yet. Click &ldquo;Add Question&rdquo; to craft
          interactive Q&amp;A.
        </p>
      ) : (
        <div className={styles.cardList}>
          {questions.map((item, idx) => (
            <div key={item.id} className={styles.itemCard}>
              <div className={styles.itemHeader}>
                <Badge tone="lavender">Question #{idx + 1}</Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={14} />}
                  onClick={() =>
                    saveQuestions(questions.filter((q) => q.id !== item.id))
                  }
                >
                  Remove
                </Button>
              </div>
              <InputField
                id={`q-prompt-${item.id}`}
                label="Question"
                placeholder="e.g. What did we order every Friday in college?"
                value={item.question}
                onChange={(e) =>
                  saveQuestions(
                    questions.map((q) =>
                      q.id === item.id ? { ...q, question: e.target.value } : q
                    )
                  )
                }
              />
              <div className={styles.twoCol}>
                <InputField
                  id={`q-answer-${item.id}`}
                  label="Answer"
                  placeholder="e.g. Extra crispy curly fries"
                  value={item.answer}
                  onChange={(e) =>
                    saveQuestions(
                      questions.map((q) =>
                        q.id === item.id ? { ...q, answer: e.target.value } : q
                      )
                    )
                  }
                />
                <InputField
                  id={`q-hint-${item.id}`}
                  label="Optional hint"
                  placeholder="e.g. Served in a red basket"
                  value={item.hint}
                  onChange={(e) =>
                    saveQuestions(
                      questions.map((q) =>
                        q.id === item.id ? { ...q, hint: e.target.value } : q
                      )
                    )
                  }
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DedicatedSongEditor({
  section,
  recipientName,
  relationship,
  customRelationship,
  occasion,
  customOccasion,
  language,
  onUpdate,
}: {
  section: SurpriseSection;
  recipientName: string;
  relationship: Relationship;
  customRelationship?: string | null;
  occasion: Occasion;
  customOccasion?: string | null;
  language: SurpriseLanguage;
  onUpdate: (content: Record<string, unknown>, isCompleted?: boolean) => void;
}) {
  const [previewPlayerOpen, setPreviewPlayerOpen] = useState(false);

  const songTitle = String(section.content.songTitle ?? '');
  const artist = String(section.content.artist ?? '');
  const musicUrl = String(section.content.musicUrl ?? '');
  const coverUrl = String(section.content.coverUrl ?? '');
  const dedicationNote = String(section.content.dedicationNote ?? '');
  const storedProvider = section.content.musicProvider as MusicProviderChoice | undefined;
  const provider: MusicProviderChoice =
    storedProvider === 'spotify' || storedProvider === 'youtube' || storedProvider === 'other'
      ? storedProvider
      : musicUrl.trim()
        ? inferMusicProvider(musicUrl)
        : 'spotify';

  const urlCheck = validateSongUrl(musicUrl, provider);
  const effectiveThumb =
    coverUrl && isSafeHttpUrl(coverUrl)
      ? coverUrl
      : urlCheck.parsed.kind === 'youtube'
        ? urlCheck.parsed.artworkUrl
        : undefined;
  const hasEmbed =
    urlCheck.valid &&
    (urlCheck.parsed.kind === 'spotify' || urlCheck.parsed.kind === 'youtube');

  return (
    <div className={styles.panelInner}>
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.panelTitle}>{section.title}</h2>
          <p className={styles.panelDesc}>
            Choose Spotify or YouTube, paste the song link, verify its embedded player preview, and write why it reminds you of them.
          </p>
        </div>
        <Button
          variant={section.isCompleted ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => onUpdate(section.content, !section.isCompleted)}
        >
          {section.isCompleted ? 'Step Ready ✓' : 'Mark Step Ready'}
        </Button>
      </div>

      <div className={styles.formStack}>
        <div className={styles.twoCol}>
          <SelectField
            id="song-provider"
            label="Song provider"
            value={provider}
            onChange={(e) =>
              onUpdate({
                ...section.content,
                musicProvider: e.target.value as MusicProviderChoice,
              })
            }
            options={[
              { value: 'spotify', label: 'Spotify (Embedded Track / Album)' },
              { value: 'youtube', label: 'YouTube (Embedded Music Video)' },
              { value: 'other', label: 'Other streaming link' },
            ]}
          />
          <InputField
            id="song-url"
            label={
              provider === 'spotify'
                ? 'Spotify track or album URL'
                : provider === 'youtube'
                  ? 'YouTube video URL'
                  : 'Music link URL'
            }
            type="url"
            placeholder={
              provider === 'spotify'
                ? 'https://open.spotify.com/track/...'
                : provider === 'youtube'
                  ? 'https://www.youtube.com/watch?v=...'
                  : 'https://...'
            }
            value={musicUrl}
            error={!urlCheck.valid ? urlCheck.message : undefined}
            hint={urlCheck.valid && urlCheck.message ? urlCheck.message : undefined}
            onChange={(e) => {
              const nextUrl = e.target.value;
              const detected = nextUrl.trim() ? inferMusicProvider(nextUrl) : provider;
              const nextProvider = detected !== 'other' ? detected : provider;
              onUpdate({
                ...section.content,
                musicUrl: nextUrl,
                musicProvider: nextProvider,
              });
            }}
          />
        </div>

        <div className={styles.twoCol}>
          <InputField
            id="song-title"
            label="Song title"
            placeholder="e.g. Golden Hour"
            value={songTitle}
            onChange={(e) =>
              onUpdate({
                ...section.content,
                songTitle: e.target.value,
              })
            }
          />
          <InputField
            id="song-artist"
            label="Artist"
            placeholder="e.g. JVKE"
            value={artist}
            onChange={(e) =>
              onUpdate({
                ...section.content,
                artist: e.target.value,
              })
            }
          />
        </div>

        <InputField
          id="song-cover-url"
          label="Album / cover image URL (optional — YouTube auto-loads artwork)"
          type="url"
          placeholder="https://..."
          value={coverUrl}
          onChange={(e) =>
            onUpdate({
              ...section.content,
              coverUrl: e.target.value,
            })
          }
        />

        {(songTitle.trim() || musicUrl.trim()) && (
          <div className={styles.songPreviewCard}>
            <div className={styles.songPreviewHeader}>
              <div className={styles.songPreviewMeta}>
                {effectiveThumb ? (
                  <img
                    src={effectiveThumb}
                    alt={`${songTitle || 'Song'} cover preview`}
                    className={styles.songThumb}
                  />
                ) : (
                  <span className={styles.songThumbFallback} aria-hidden="true">
                    <Music size={22} />
                  </span>
                )}
                <div>
                  <p className={styles.songPreviewTitle}>
                    {songTitle.trim() || 'Dedicated Song Preview'}
                  </p>
                  <p className={styles.songPreviewArtist}>
                    {artist.trim() ||
                      (urlCheck.parsed.kind === 'spotify'
                        ? 'Spotify Embed'
                        : urlCheck.parsed.kind === 'youtube'
                          ? 'YouTube Embed'
                          : 'Music Link')}
                  </p>
                </div>
              </div>

              <div className={styles.songPreviewActions}>
                {hasEmbed && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={previewPlayerOpen ? <EyeOff size={14} /> : <Play size={14} />}
                    onClick={() => setPreviewPlayerOpen((prev) => !prev)}
                  >
                    {previewPlayerOpen ? 'Hide Preview Player' : 'Preview Embedded Player'}
                  </Button>
                )}
                {urlCheck.parsed.kind !== 'invalid' && (
                  <a
                    href={urlCheck.parsed.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="ghost" size="sm" icon={<ExternalLink size={14} />}>
                      Open Source
                    </Button>
                  </a>
                )}
              </div>
            </div>

            {previewPlayerOpen &&
              (urlCheck.parsed.kind === 'spotify' || urlCheck.parsed.kind === 'youtube') && (
                <div className={styles.songIframeWrap}>
                  <iframe
                    title={`${songTitle || 'Song'} editor preview`}
                    src={urlCheck.parsed.embedUrl}
                    className={
                      urlCheck.parsed.kind === 'spotify'
                        ? styles.songSpotifyFrame
                        : styles.songYoutubeFrame
                    }
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
              )}
          </div>
        )}

        <TextareaField
          id="song-note"
          label="Why this song?"
          placeholder="Tell them the memory attached to this track..."
          value={dedicationNote}
          onChange={(e) =>
            onUpdate({
              ...section.content,
              dedicationNote: e.target.value,
            })
          }
        />

        <AiAssistantPanel
          categories={['song_descriptions']}
          defaultCategory="song_descriptions"
          recipientName={recipientName}
          relationship={relationship}
          customRelationship={customRelationship}
          occasion={occasion}
          customOccasion={customOccasion}
          defaultLanguage={language}
          songTitle={songTitle}
          songArtist={artist}
          insertLabel="Use as Song Note"
          onInsert={(text) =>
            onUpdate({
              ...section.content,
              dedicationNote: text,
            })
          }
        />
      </div>
    </div>
  );
}

