import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, PartyPopper } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { InputField } from '../components/ui/FormFields';
import { PolaroidCard } from '../components/ui/PolaroidCard';
import { ErrorBanner } from '../components/ui/StateFeedback';
import styles from './AuthPages.module.css';

export function SignupPage() {
  const { signup, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    const nextFieldErrors: Record<string, string> = {};

    if (name.trim().length < 2) {
      nextFieldErrors.name = 'Please enter your name (at least 2 characters).';
    }
    if (!email.trim() || !email.includes('@')) {
      nextFieldErrors.email = 'Please enter a valid email address.';
    }
    if (password.length < 8) {
      nextFieldErrors.password = 'Password must be at least 8 characters long.';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await signup({ name: name.trim(), email: email.trim(), password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
        setFormError(err.message);
      } else {
        setFormError('Could not create your account. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={`${styles.authWrapper} reveal-up`}>
      <section className={styles.authCard}>
        <div className={styles.cardHeader}>
          <Badge tone="pink">
            <PartyPopper size={14} />
            <span>Start creating</span>
          </Badge>
          <h1 className={styles.cardTitle}>Create your account</h1>
          <p className={styles.cardSubtitle}>
            Build personalized keepsake pages with photos, inside jokes, music, and
            secret notes — anytime, anywhere.
          </p>
        </div>

        {formError && <ErrorBanner message={formError} />}

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <InputField
            id="signup-name"
            label="Your name"
            type="text"
            autoComplete="name"
            placeholder="e.g. Jordan"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={fieldErrors.name}
            required
          />

          <InputField
            id="signup-email"
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            required
          />

          <InputField
            id="signup-password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            hint="Use 8 or more characters to protect your surprise drafts."
            required
            rightAdornment={
              <button
                type="button"
                className={styles.eyeButton}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            }
          />

          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
            Create Account
          </Button>
        </form>

        <p className={styles.switchText}>
          Already have an account?{' '}
          <Link to="/login" className={styles.switchLink}>
            Log in
          </Link>
        </p>
      </section>

      <aside className={styles.sideSpotlight} aria-hidden="true">
        <PolaroidCard
          tilt="left"
          tapeColor="lavender"
          tint="butter"
          caption="Made for partners, best friends, family & anyone special."
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <span style={{ fontSize: '2rem' }}>📸🎶</span>
            <h2 style={{ fontSize: '1.45rem' }}>6 interactive story steps</h2>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.95rem' }}>
              Choose any occasion — or just because — then craft each surprise chapter at
              your own pace.
            </p>
          </div>
        </PolaroidCard>
      </aside>
    </div>
  );
}
