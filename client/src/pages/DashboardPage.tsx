import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Check,
  Copy,
  Edit3,
  Eye,
  Heart,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiClientError } from '../services/apiClient';
import * as surprisesApi from '../services/surprisesApi';
import type { SurpriseSummary } from '../types/api';
import { getOccasionBadgeLabel } from '../utils/occasionCopy';
import { formatRelationshipLabel, resolveSurpriseTheme } from '../utils/themeConfig';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { PolaroidCard } from '../components/ui/PolaroidCard';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/StateFeedback';
import styles from './DashboardPage.module.css';

const TINTS: Array<'pink' | 'lavender' | 'butter'> = ['pink', 'lavender', 'butter'];
const TAPES: Array<'butter' | 'pink' | 'lavender'> = ['butter', 'pink', 'lavender'];
const TILTS: Array<'left' | 'right' | 'none'> = ['left', 'right', 'none'];

function formatDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [surprises, setSurprises] = useState<SurpriseSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<SurpriseSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadSurprises = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await surprisesApi.listSurprises();
      setSurprises(res.surprises);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Could not load your surprises.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSurprises();
  }, [loadSurprises]);

  const stats = useMemo(() => {
    const published = surprises.filter((s) => s.status === 'published').length;
    const drafts = surprises.length - published;
    return { total: surprises.length, published, drafts };
  }, [surprises]);

  async function handleCopyPrivateLink(slug: string) {
    const url = `${window.location.origin}/s/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      window.setTimeout(() => {
        setCopiedSlug((curr) => (curr === slug ? null : curr));
      }, 2200);
    } catch {
      setError(`Copy this private link: ${url}`);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await surprisesApi.deleteSurprise(deleteTarget.id);
      setSurprises((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setDeleteError(err.message);
      } else {
        setDeleteError('Unable to delete this surprise right now.');
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className={`${styles.page} reveal-up`}>
      <section className={styles.welcomeBanner}>
        <div className={styles.welcomeCopy}>
          <Badge tone="pink">
            <Sparkles size={14} />
            <span>Your Surprise Studio</span>
          </Badge>
          <h1 className={styles.welcomeTitle}>
            Welcome back, {user?.name ?? 'Creator'}!
          </h1>
          <p className={styles.welcomeText}>
            Make someone feel special anytime, anywhere. Save drafts as you gather
            memories and share a private link whenever you&apos;re ready.
          </p>
          <div className={styles.statPills}>
            <span className={styles.statPill}>{stats.total} Total</span>
            <span className={styles.statPill}>{stats.published} Published</span>
            <span className={styles.statPill}>{stats.drafts} Drafts</span>
          </div>
        </div>

        <div className={styles.welcomeActions}>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            icon={<Plus size={19} />}
            onClick={() => navigate('/surprises/new')}
          >
            Create New Surprise
          </Button>
        </div>
      </section>

      <section className={styles.listSection} aria-labelledby="saved-surprises-heading">
        <div className={styles.sectionHeader}>
          <h2 id="saved-surprises-heading" className={styles.sectionTitle}>
            Saved Surprises
          </h2>
          {!isLoading && surprises.length > 0 && (
            <span className={styles.countHint}>
              {surprises.length} {surprises.length === 1 ? 'project' : 'projects'}
            </span>
          )}
        </div>

        {error && (
          <ErrorBanner
            message={error}
            action={
              <Button variant="ghost" size="sm" onClick={loadSurprises}>
                Retry
              </Button>
            }
          />
        )}

        {isLoading ? (
          <LoadingState message="Gathering your surprises..." />
        ) : surprises.length === 0 ? (
          <EmptyState
            icon={<Heart size={28} />}
            title="No surprises yet"
            description="Create a personalized keepsake for any occasion — or just because — filled with memories, music, and moments that matter."
            action={
              <Button
                variant="primary"
                size="lg"
                icon={<Plus size={18} />}
                onClick={() => navigate('/surprises/new')}
              >
                Create Your First Surprise
              </Button>
            }
          />
        ) : (
          <div className={styles.grid}>
            {surprises.map((surprise, index) => {
              const tint = TINTS[index % TINTS.length];
              const tapeColor = TAPES[index % TAPES.length];
              const tilt = TILTS[index % TILTS.length];
              const isPublished = surprise.status === 'published';
              const lang = surprise.language ?? 'en';
              const occasionLabel = getOccasionBadgeLabel(
                surprise.occasion,
                surprise.customOccasion,
                lang
              );
              const relationLabel = formatRelationshipLabel(
                surprise.relationship,
                surprise.customRelationship,
                lang
              );
              const theme = resolveSurpriseTheme(
                surprise.themePreset,
                surprise.relationship
              );
              const displayDate = surprise.surpriseDate ?? surprise.birthdayDate;

              return (
                <PolaroidCard
                  key={surprise.id}
                  tint={tint}
                  tapeColor={tapeColor}
                  tilt={tilt}
                  caption={`For ${surprise.recipientName}`}
                  footer={
                    <div className={styles.cardActions}>
                      <Link to={`/surprises/${surprise.id}/edit`} className={styles.actionGrow}>
                        <Button variant="secondary" size="sm" fullWidth icon={<Edit3 size={15} />}>
                          Edit
                        </Button>
                      </Link>
                      <Link
                        to={`/surprises/${surprise.id}/preview`}
                        className={styles.actionGrow}
                      >
                        <Button variant="butter" size="sm" fullWidth icon={<Eye size={15} />}>
                          Preview
                        </Button>
                      </Link>
                      {isPublished && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className={styles.actionGrow}
                          onClick={() => handleCopyPrivateLink(surprise.slug)}
                          icon={
                            copiedSlug === surprise.slug ? (
                              <Check size={15} />
                            ) : (
                              <Copy size={15} />
                            )
                          }
                          aria-label={`Copy private link for ${surprise.title}`}
                        >
                          {copiedSlug === surprise.slug ? 'Copied' : 'Link'}
                        </Button>
                      )}
                      <Button
                        variant="danger"
                        size="sm"
                        className={styles.actionGrow}
                        icon={<Trash2 size={15} />}
                        aria-label={`Delete ${surprise.title}`}
                        onClick={() => {
                          setDeleteError('');
                          setDeleteTarget(surprise);
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  }
                >
                  <div className={styles.cardTopRow}>
                    <Badge tone={isPublished ? 'mint' : 'butter'}>
                      {isPublished ? 'Published' : 'Draft'}
                    </Badge>
                    <div className={styles.badgeGroup}>
                      <Badge tone="pink">{occasionLabel}</Badge>
                      <Badge tone="lavender">{relationLabel}</Badge>
                      {lang === 'hi' && <Badge tone="butter">हिंदी</Badge>}
                    </div>
                  </div>

                  <div className={styles.cardBody}>
                    <h3 className={styles.cardTitle}>{surprise.title}</h3>
                    <p className={styles.cardIntro}>{surprise.personalIntro}</p>
                  </div>

                  <div className={styles.cardMeta}>
                    {displayDate ? (
                      <span className={styles.metaItem}>
                        <Calendar size={14} />
                        <span>{formatDate(displayDate)}</span>
                      </span>
                    ) : (
                      <span className={styles.metaItem}>Anytime</span>
                    )}
                    <span className={styles.metaItem}>
                      {surprise.completedSections}/{surprise.totalSections} steps ready •{' '}
                      {theme.name}
                    </span>
                  </div>
                </PolaroidCard>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        isOpen={Boolean(deleteTarget)}
        title="Delete this surprise?"
        onClose={() => {
          if (!isDeleting) {
            setDeleteTarget(null);
            setDeleteError('');
          }
        }}
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
            >
              Keep Surprise
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isDeleting}
              onClick={handleConfirmDelete}
            >
              Yes, Delete Forever
            </Button>
          </>
        }
      >
        <p>
          Are you sure you want to delete{' '}
          <strong>{deleteTarget?.title}</strong> for{' '}
          <strong>{deleteTarget?.recipientName}</strong>? All saved sections and notes in
          this surprise will be permanently removed.
        </p>
        {deleteError && (
          <div style={{ marginTop: '12px' }}>
            <ErrorBanner message={deleteError} />
          </div>
        )}
      </Modal>
    </div>
  );
}
