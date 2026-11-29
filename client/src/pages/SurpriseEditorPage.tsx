import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  HeartHandshake,
  Laugh,
  Lock,
  Music,
  Plus,
  Quote,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { ApiClientError } from '../services/apiClient';
import * as surprisesApi from '../services/surprisesApi';
import {
  RELATIONSHIPS,
  type Relationship,
  type SectionKey,
  type StorageStatus,
  type SurpriseDetail,
  type SurpriseSection,
} from '../types/api';
import { AiAssistantPanel } from '../components/ai/AiAssistantPanel';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { InputField, SelectField, TextareaField } from '../components/ui/FormFields';
import { ErrorBanner, LoadingState } from '../components/ui/StateFeedback';
import styles from './SurpriseEditorPage.module.css';

type EditorStepId = 'details' | SectionKey;

interface MomentItem {
  id: string;
  title: string;
  dateLabel: string;
  caption: string;
}

interface JokeItem {
  id: string;
  punchline: string;
  backstory: string;
}

interface QuestionItem {
  id: string;
  question: string;
  answer: string;
  hint: string;
}

const STEP_META: ReadonlyArray<{
  id: EditorStepId;
  label: string;
  shortLabel: string;
}> = [
  { id: 'details', label: 'Surprise Details', shortLabel: 'Details' },
  { id: 'photo_memories', label: 'Photo Memories', shortLabel: 'Photos' },
  { id: 'captions_moments', label: 'Captions & Moments', shortLabel: 'Moments' },
  { id: 'inside_jokes', label: 'Inside Jokes', shortLabel: 'Jokes' },
  { id: 'friendship_facts', label: 'Facts & Q&A', shortLabel: 'Q&A' },
  { id: 'dedicated_song', label: 'Dedicated Song', shortLabel: 'Song' },
  { id: 'secret_message', label: 'Secret Message', shortLabel: 'Secret' },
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

  const autosaveTimerRef = useRef<number | null>(null);

  const fetchEditorData = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setLoadError('');
    try {
      const res = await surprisesApi.getSurprise(id);
      setSurprise(res.surprise);
      setStorage(res.storage);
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
    return () => {
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
      }
    };
  }, [fetchEditorData]);

  const scheduleAutosave = useCallback((fn: () => Promise<void>) => {
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    setSaveState('saving');
    setSaveError('');
    autosaveTimerRef.current = window.setTimeout(async () => {
      try {
        await fn();
        setSaveState('saved');
      } catch (err) {
        setSaveState('error');
        if (err instanceof ApiClientError) {
          setSaveError(err.message);
        } else {
          setSaveError('Autosave failed. Please check your input.');
        }
      }
    }, 550);
  }, []);

  const currentSection: SurpriseSection | undefined = useMemo(() => {
    if (!surprise || activeStep === 'details') return undefined;
    return surprise.sections.find((s) => s.sectionKey === activeStep);
  }, [surprise, activeStep]);

  function updateDetailsField<
    K extends 'title' | 'recipientName' | 'relationship' | 'birthdayDate' | 'personalIntro',
  >(field: K, value: SurpriseDetail[K]) {
    if (!surprise || !id) return;
    const next = { ...surprise, [field]: value };
    setSurprise(next);

    if (
      next.title.trim().length < 2 ||
      !next.recipientName.trim() ||
      !next.birthdayDate ||
      next.personalIntro.trim().length < 10
    ) {
      return;
    }

    scheduleAutosave(async () => {
      await surprisesApi.updateSurprise(id, {
        title: next.title,
        recipientName: next.recipientName,
        relationship: next.relationship,
        birthdayDate: next.birthdayDate,
        personalIntro: next.personalIntro,
      });
    });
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

    scheduleAutosave(async () => {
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
      await surprisesApi.requestMediaPresign(id, {
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      });
      setUploadCheckIsError(false);
      setUploadCheckMessage(
        `Validated "${file.name}" and generated signed upload instructions from cloud storage.`
      );
    } catch (err) {
      setUploadCheckIsError(true);
      setUploadCheckMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Could not prepare cloud upload for this image.'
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
                    Update the recipient details and opening birthday wish. Edits autosave
                    automatically.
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
                    onChange={(e) =>
                      updateDetailsField('relationship', e.target.value as Relationship)
                    }
                    options={RELATIONSHIPS.map((rel) => ({ value: rel, label: rel }))}
                  />
                </div>
                <InputField
                  id="edit-date"
                  label="Birthday date"
                  type="date"
                  value={surprise.birthdayDate}
                  onChange={(e) => updateDetailsField('birthdayDate', e.target.value)}
                />
                <TextareaField
                  id="edit-intro"
                  label="Personal introduction"
                  value={surprise.personalIntro}
                  onChange={(e) => updateDetailsField('personalIntro', e.target.value)}
                  maxLength={2000}
                />

                <AiAssistantPanel
                  categories={['birthday_wishes', 'shayari_poetry', 'friendship_messages']}
                  defaultCategory="birthday_wishes"
                  recipientName={surprise.recipientName}
                  relationship={surprise.relationship}
                  insertLabel="Use as Personal Intro"
                  onInsert={(text) => updateDetailsField('personalIntro', text)}
                />
              </div>
            </div>
          )}

          {currentSection && activeStep === 'photo_memories' && (
            <div className={styles.panelInner}>
              <div className={styles.panelHeader}>
                <div>
                  <h2 className={styles.panelTitle}>{currentSection.title}</h2>
                  <p className={styles.panelDesc}>
                    Add a welcome note or Polaroid caption for your gallery and validate
                    photos for cloud upload.
                  </p>
                </div>
                <Button
                  variant={currentSection.isCompleted ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() =>
                    updateSectionContent(
                      'photo_memories',
                      currentSection.content,
                      !currentSection.isCompleted
                    )
                  }
                >
                  {currentSection.isCompleted ? 'Step Ready ✓' : 'Mark Step Ready'}
                </Button>
              </div>

              <TextareaField
                id="photo-intro-note"
                label="Gallery intro note / featured caption"
                placeholder="e.g. A few snapshots from our favorite adventures together..."
                value={String(currentSection.content.introNote ?? '')}
                onChange={(e) =>
                  updateSectionContent('photo_memories', {
                    ...currentSection.content,
                    introNote: e.target.value,
                  })
                }
              />

              <AiAssistantPanel
                categories={['photo_captions', 'shayari_poetry']}
                defaultCategory="photo_captions"
                recipientName={surprise.recipientName}
                relationship={surprise.relationship}
                insertLabel="Use as Gallery Note"
                onInsert={(text) =>
                  updateSectionContent('photo_memories', {
                    ...currentSection.content,
                    introNote: text,
                  })
                }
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
                      handleValidateAndPresignFile(file);
                      e.target.value = '';
                    }}
                  />
                  <span>
                    {isCheckingUpload
                      ? 'Checking upload validation...'
                      : 'Select an image to validate & test cloud presign'}
                  </span>
                </label>

                {uploadCheckMessage && (
                  <p
                    className={
                      uploadCheckIsError ? styles.uploadError : styles.uploadSuccess
                    }
                    role={uploadCheckIsError ? 'alert' : 'status'}
                  >
                    {uploadCheckMessage}
                  </p>
                )}
              </div>
            </div>
          )}

          {currentSection && activeStep === 'captions_moments' && (
            <MomentsEditor
              section={currentSection}
              recipientName={surprise.recipientName}
              relationship={surprise.relationship}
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
              onUpdate={(content, isCompleted) =>
                updateSectionContent('friendship_facts', content, isCompleted)
              }
            />
          )}

          {currentSection && activeStep === 'dedicated_song' && (
            <div className={styles.panelInner}>
              <div className={styles.panelHeader}>
                <div>
                  <h2 className={styles.panelTitle}>{currentSection.title}</h2>
                  <p className={styles.panelDesc}>
                    Pick a song that reminds you of them and add a music streaming link.
                  </p>
                </div>
                <Button
                  variant={currentSection.isCompleted ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() =>
                    updateSectionContent(
                      'dedicated_song',
                      currentSection.content,
                      !currentSection.isCompleted
                    )
                  }
                >
                  {currentSection.isCompleted ? 'Step Ready ✓' : 'Mark Step Ready'}
                </Button>
              </div>

              <div className={styles.formStack}>
                <div className={styles.twoCol}>
                  <InputField
                    id="song-title"
                    label="Song title"
                    placeholder="e.g. Golden Hour"
                    value={String(currentSection.content.songTitle ?? '')}
                    onChange={(e) =>
                      updateSectionContent('dedicated_song', {
                        ...currentSection.content,
                        songTitle: e.target.value,
                      })
                    }
                  />
                  <InputField
                    id="song-artist"
                    label="Artist"
                    placeholder="e.g. JVKE"
                    value={String(currentSection.content.artist ?? '')}
                    onChange={(e) =>
                      updateSectionContent('dedicated_song', {
                        ...currentSection.content,
                        artist: e.target.value,
                      })
                    }
                  />
                </div>
                <InputField
                  id="song-url"
                  label="Music link (Spotify, Apple Music, or YouTube)"
                  type="url"
                  placeholder="https://open.spotify.com/track/..."
                  value={String(currentSection.content.musicUrl ?? '')}
                  onChange={(e) =>
                    updateSectionContent('dedicated_song', {
                      ...currentSection.content,
                      musicUrl: e.target.value,
                    })
                  }
                />
                <TextareaField
                  id="song-note"
                  label="Why this song?"
                  placeholder="Tell them the memory attached to this track..."
                  value={String(currentSection.content.dedicationNote ?? '')}
                  onChange={(e) =>
                    updateSectionContent('dedicated_song', {
                      ...currentSection.content,
                      dedicationNote: e.target.value,
                    })
                  }
                />

                <AiAssistantPanel
                  categories={['song_descriptions']}
                  defaultCategory="song_descriptions"
                  recipientName={surprise.recipientName}
                  relationship={surprise.relationship}
                  songTitle={String(currentSection.content.songTitle ?? '')}
                  songArtist={String(currentSection.content.artist ?? '')}
                  insertLabel="Use as Song Note"
                  onInsert={(text) =>
                    updateSectionContent('dedicated_song', {
                      ...currentSection.content,
                      dedicationNote: text,
                    })
                  }
                />
              </div>
            </div>
          )}

          {currentSection && activeStep === 'secret_message' && (
            <div className={styles.panelInner}>
              <div className={styles.panelHeader}>
                <div>
                  <h2 className={styles.panelTitle}>{currentSection.title}</h2>
                  <p className={styles.panelDesc}>
                    Write a sealed birthday letter they unlock at the very end of their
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
                  placeholder="e.g. Tap to open your birthday letter"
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
                  placeholder="Write everything you want them to remember on their birthday..."
                  value={String(currentSection.content.message ?? '')}
                  onChange={(e) =>
                    updateSectionContent('secret_message', {
                      ...currentSection.content,
                      message: e.target.value,
                    })
                  }
                />

                <AiAssistantPanel
                  categories={['birthday_wishes', 'shayari_poetry', 'friendship_messages']}
                  defaultCategory="birthday_wishes"
                  recipientName={surprise.recipientName}
                  relationship={surprise.relationship}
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
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function MomentsEditor({
  section,
  recipientName,
  relationship,
  onUpdate,
}: {
  section: SurpriseSection;
  recipientName: string;
  relationship: Relationship;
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
  onUpdate,
}: {
  section: SurpriseSection;
  recipientName: string;
  relationship: Relationship;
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
  onUpdate,
}: {
  section: SurpriseSection;
  recipientName: string;
  relationship: Relationship;
  onUpdate: (content: Record<string, unknown>, isCompleted?: boolean) => void;
}) {
  const questions = Array.isArray(section.content.questions)
    ? (section.content.questions as QuestionItem[])
    : [];
  const appreciationNote = String(section.content.appreciationNote ?? '');

  function saveQuestions(nextQuestions: QuestionItem[]) {
    onUpdate({ ...section.content, questions: nextQuestions });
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
        insertLabel="Use as Appreciation Note"
        onInsert={(text) =>
          onUpdate({ ...section.content, appreciationNote: text })
        }
      />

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
