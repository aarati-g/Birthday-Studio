import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Sparkles } from 'lucide-react';
import { ApiClientError } from '../services/apiClient';
import * as surprisesApi from '../services/surprisesApi';
import { RELATIONSHIPS, type Relationship } from '../types/api';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { InputField, SelectField, TextareaField } from '../components/ui/FormFields';
import { PolaroidCard } from '../components/ui/PolaroidCard';
import { ErrorBanner } from '../components/ui/StateFeedback';
import styles from './CreateSurprisePage.module.css';

export function CreateSurprisePage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [relationship, setRelationship] = useState<Relationship>('Best Friend');
  const [birthdayDate, setBirthdayDate] = useState('');
  const [personalIntro, setPersonalIntro] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');

    const nextErrors: Record<string, string> = {};
    if (title.trim().length < 2) {
      nextErrors.title = 'Give your surprise a title (at least 2 characters).';
    }
    if (!recipientName.trim()) {
      nextErrors.recipientName = "Enter the recipient's name.";
    }
    if (!birthdayDate) {
      nextErrors.birthdayDate = 'Choose the birthday date.';
    }
    if (personalIntro.trim().length < 10) {
      nextErrors.personalIntro =
        'Write a short personal introduction (at least 10 characters).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const { surprise } = await surprisesApi.createSurprise({
        title: title.trim(),
        recipientName: recipientName.trim(),
        relationship,
        birthdayDate,
        personalIntro: personalIntro.trim(),
      });
      navigate(`/surprises/${surprise.id}/edit`, { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
        setFormError(err.message);
      } else {
        setFormError('Could not create your surprise. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={`${styles.page} reveal-up`}>
      <div className={styles.topRow}>
        <Link to="/dashboard" className={styles.backLink}>
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      <div className={styles.layout}>
        <section className={styles.formCard}>
          <div className={styles.header}>
            <Badge tone="butter">
              <Sparkles size={14} />
              <span>New Birthday Project</span>
            </Badge>
            <h1 className={styles.title}>Who are we celebrating?</h1>
            <p className={styles.subtitle}>
              Start with the essentials. We&apos;ll save your project as a private draft
              and open the 6-step surprise studio next.
            </p>
          </div>

          {formError && <ErrorBanner message={formError} />}

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <InputField
              id="surprise-title"
              label="Surprise title"
              placeholder="e.g. Happy 25th, Maya!"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              error={fieldErrors.title}
              maxLength={120}
              required
            />

            <div className={styles.twoCol}>
              <InputField
                id="recipient-name"
                label="Recipient's name"
                placeholder="e.g. Maya"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                error={fieldErrors.recipientName}
                maxLength={80}
                required
              />

              <SelectField
                id="relationship"
                label="Relationship"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value as Relationship)}
                error={fieldErrors.relationship}
                options={RELATIONSHIPS.map((rel) => ({ value: rel, label: rel }))}
              />
            </div>

            <InputField
              id="birthday-date"
              label="Birthday date"
              type="date"
              value={birthdayDate}
              onChange={(e) => setBirthdayDate(e.target.value)}
              error={fieldErrors.birthdayDate}
              required
            />

            <TextareaField
              id="personal-intro"
              label="Personal introduction"
              placeholder="Write a warm opening note they'll see first when they open their surprise..."
              value={personalIntro}
              onChange={(e) => setPersonalIntro(e.target.value)}
              error={fieldErrors.personalIntro}
              hint="You can keep editing this anytime inside the Surprise Editor."
              maxLength={2000}
              required
            />

            <div className={styles.submitRow}>
              <Link to="/dashboard">
                <Button variant="ghost" size="lg">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting}>
                Create &amp; Open Studio
              </Button>
            </div>
          </form>
        </section>

        <aside className={styles.previewPane} aria-label="Live Polaroid card preview">
          <p className={styles.previewHeading}>Live Polaroid Preview</p>
          <PolaroidCard
            tilt="right"
            tapeColor="pink"
            tint="lavender"
            caption={`For ${recipientName.trim() || 'Someone Special'}`}
          >
            <div className={styles.previewMeta}>
              <Badge tone="butter">Draft</Badge>
              <Badge tone="pink">{relationship}</Badge>
            </div>
            <h2 className={styles.previewTitle}>
              {title.trim() || 'Your Birthday Surprise Title'}
            </h2>
            <p className={styles.previewIntro}>
              {personalIntro.trim() ||
                'Your heartfelt opening note will greet them right here in a warm keepsake layout.'}
            </p>
            <div className={styles.previewDate}>
              <Calendar size={14} />
              <span>{birthdayDate || 'Pick a celebration date'}</span>
            </div>
          </PolaroidCard>
        </aside>
      </div>
    </div>
  );
}
