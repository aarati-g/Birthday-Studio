import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Sparkles } from 'lucide-react';
import { ApiClientError } from '../services/apiClient';
import * as surprisesApi from '../services/surprisesApi';
import {
  OCCASIONS,
  RELATIONSHIPS,
  SURPRISE_LANGUAGES,
  type Occasion,
  type Relationship,
  type SurpriseLanguage,
  type ThemeKey,
} from '../types/api';
import { getOccasionBadgeLabel } from '../utils/occasionCopy';
import {
  formatRelationshipLabel,
  getDefaultThemeForRelationship,
  SURPRISE_THEMES,
  themeToCssStyle,
} from '../utils/themeConfig';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { InputField, SelectField, TextareaField } from '../components/ui/FormFields';
import { PolaroidCard } from '../components/ui/PolaroidCard';
import { ErrorBanner } from '../components/ui/StateFeedback';
import { ThemePicker } from '../components/ui/ThemePicker';
import styles from './CreateSurprisePage.module.css';

const LANGUAGE_LABELS: Record<SurpriseLanguage, string> = {
  en: 'English',
  hi: 'हिंदी (Hindi)',
};

export function CreateSurprisePage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [relationship, setRelationship] = useState<Relationship>('Best Friend');
  const [customRelationship, setCustomRelationship] = useState('');
  const [occasion, setOccasion] = useState<Occasion>('Just Because');
  const [customOccasion, setCustomOccasion] = useState('');
  const [language, setLanguage] = useState<SurpriseLanguage>('en');
  const [themePreset, setThemePreset] = useState<ThemeKey>(
    getDefaultThemeForRelationship('Best Friend')
  );
  const [isManualTheme, setIsManualTheme] = useState(false);
  const [surpriseDate, setSurpriseDate] = useState('');
  const [personalIntro, setPersonalIntro] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function handleRelationshipChange(nextRelationship: Relationship) {
    setRelationship(nextRelationship);
    if (!isManualTheme) {
      setThemePreset(getDefaultThemeForRelationship(nextRelationship));
    }
  }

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
    if (relationship === 'Custom' && customRelationship.trim().length < 2) {
      nextErrors.customRelationship =
        'Enter the custom relationship label (at least 2 characters).';
    }
    if (occasion === 'Custom Occasion' && customOccasion.trim().length < 2) {
      nextErrors.customOccasion = 'Enter your custom occasion name (at least 2 characters).';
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
        customRelationship:
          (relationship === 'Custom' || relationship === 'Other') &&
          customRelationship.trim()
            ? customRelationship.trim()
            : null,
        occasion,
        customOccasion:
          occasion === 'Custom Occasion' ? customOccasion.trim() || null : null,
        language,
        themePreset,
        surpriseDate: surpriseDate.trim() || null,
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

  const previewOccasion = getOccasionBadgeLabel(occasion, customOccasion, language);
  const previewRelationship = formatRelationshipLabel(
    relationship,
    customRelationship,
    language
  );
  const activeTheme = SURPRISE_THEMES[themePreset];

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
              <span>New Surprise Project</span>
            </Badge>
            <h1 className={styles.title}>Who would you like to surprise?</h1>
            <p className={styles.subtitle}>
              Create a keepsake for any occasion in English or हिंदी. We&apos;ll save your
              project as a private draft and open the 6-step surprise studio next.
            </p>
          </div>

          {formError && <ErrorBanner message={formError} />}

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <InputField
              id="surprise-title"
              label="Surprise title"
              placeholder={
                language === 'hi'
                  ? 'उदा. माँ के लिए एक प्यारा सरप्राइज़'
                  : 'e.g. A Little Note for Mom'
              }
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
                placeholder="e.g. Mom, Maya, Alex"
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
                onChange={(e) =>
                  handleRelationshipChange(e.target.value as Relationship)
                }
                error={fieldErrors.relationship}
                options={RELATIONSHIPS.map((rel) => ({ value: rel, label: rel }))}
              />
            </div>

            {(relationship === 'Custom' || relationship === 'Other') && (
              <InputField
                id="custom-relationship"
                label="Custom relationship label"
                placeholder="e.g. Mentor, Grandmother, Soul Sister, Cousin"
                value={customRelationship}
                onChange={(e) => setCustomRelationship(e.target.value)}
                error={fieldErrors.customRelationship}
                maxLength={60}
                required={relationship === 'Custom'}
              />
            )}

            <div className={styles.twoCol}>
              <SelectField
                id="occasion"
                label="Surprise type / occasion"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value as Occasion)}
                error={fieldErrors.occasion}
                options={OCCASIONS.map((occ) => ({ value: occ, label: occ }))}
              />

              <SelectField
                id="surprise-language"
                label="Experience language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as SurpriseLanguage)}
                options={SURPRISE_LANGUAGES.map((lang) => ({
                  value: lang,
                  label: LANGUAGE_LABELS[lang],
                }))}
                hint="Controls recipient messages, prompts, and default AI language."
              />
            </div>

            {occasion === 'Custom Occasion' && (
              <InputField
                id="custom-occasion"
                label="Custom occasion name"
                placeholder="e.g. Graduation, Housewarming, Mother's Day"
                value={customOccasion}
                onChange={(e) => setCustomOccasion(e.target.value)}
                error={fieldErrors.customOccasion}
                maxLength={60}
                required
              />
            )}

            <InputField
              id="surprise-date"
              label="Surprise date (optional)"
              type="date"
              value={surpriseDate}
              onChange={(e) => setSurpriseDate(e.target.value)}
              error={fieldErrors.surpriseDate}
              hint="Optional — leave blank for anytime surprises."
            />

            <ThemePicker
              relationship={relationship}
              selectedTheme={themePreset}
              language={language}
              isManualOverride={isManualTheme}
              onSelectTheme={(nextTheme) => {
                setThemePreset(nextTheme);
                setIsManualTheme(true);
              }}
              onResetToSuggested={() => {
                setThemePreset(getDefaultThemeForRelationship(relationship));
                setIsManualTheme(false);
              }}
            />

            <TextareaField
              id="personal-intro"
              label="Personal introduction"
              placeholder={
                language === 'hi'
                  ? 'एक प्यारा शुरुआती संदेश लिखें जिसे वे सरप्राइज़ खोलते ही पढ़ें...'
                  : "Write a warm opening note they'll see first when they open their surprise..."
              }
              value={personalIntro}
              onChange={(e) => setPersonalIntro(e.target.value)}
              error={fieldErrors.personalIntro}
              hint="You can keep editing this and choose sharing settings inside the Surprise Editor."
              maxLength={2000}
              required
            />

            <div className={styles.submitRow}>
              <Link to="/dashboard" className={styles.submitBtnWrap}>
                <Button variant="ghost" size="lg" fullWidth>
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                className={styles.submitBtnWrap}
              >
                Create &amp; Open Studio
              </Button>
            </div>
          </form>
        </section>

        <aside
          className={styles.previewPane}
          aria-label="Live Polaroid card preview"
          style={themeToCssStyle(activeTheme)}
        >
          <p className={styles.previewHeading}>
            Live Polaroid Preview ({activeTheme.name})
          </p>
          <PolaroidCard
            tilt="right"
            tapeColor="pink"
            tint="lavender"
            caption={
              language === 'hi'
                ? `${recipientName.trim() || 'ख़ास व्यक्ति'} के लिए`
                : `For ${recipientName.trim() || 'Someone Special'}`
            }
          >
            <div className={styles.previewMeta}>
              <Badge tone="butter">
                {language === 'hi' ? 'हिंदी' : 'English'}
              </Badge>
              <div className={styles.previewBadgeGroup}>
                <Badge tone="pink">{previewOccasion}</Badge>
                <Badge tone="lavender">{previewRelationship}</Badge>
              </div>
            </div>
            <h2 className={styles.previewTitle}>
              {title.trim() || 'Your Surprise Title'}
            </h2>
            <p className={styles.previewIntro}>
              {personalIntro.trim() ||
                'Your heartfelt opening note will greet them right here in a warm keepsake layout.'}
            </p>
            <div className={styles.previewDate}>
              <Calendar size={14} />
              <span>
                {surpriseDate ||
                  (language === 'hi' ? 'हमेशा ख़ास' : 'Anytime — Just for you')}
              </span>
            </div>
          </PolaroidCard>
        </aside>
      </div>
    </div>
  );
}
