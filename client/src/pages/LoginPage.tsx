import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { InputField } from '../components/ui/FormFields';
import { PolaroidCard } from '../components/ui/PolaroidCard';
import { ErrorBanner } from '../components/ui/StateFeedback';
import styles from './AuthPages.module.css';

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget =
    (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    const nextFieldErrors: Record<string, string> = {};

    if (!email.trim()) {
      nextFieldErrors.email = 'Please enter your email address.';
    }
    if (!password) {
      nextFieldErrors.password = 'Please enter your password.';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
        setFormError(err.message);
      } else {
        setFormError('Could not sign you in. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={`${styles.authWrapper} reveal-up`}>
      <section className={styles.authCard}>
        <div className={styles.cardHeader}>
          <Badge tone="lavender">
            <Sparkles size={14} />
            <span>Welcome back</span>
          </Badge>
          <h1 className={styles.cardTitle}>Log in to your studio</h1>
          <p className={styles.cardSubtitle}>
            Pick up right where you left off crafting personal surprises that matter.
          </p>
        </div>

        {formError && <ErrorBanner message={formError} />}

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <InputField
            id="login-email"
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
            id="login-password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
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
            Log In
          </Button>
        </form>

        <p className={styles.switchText}>
          New to Surprise Studio?{' '}
          <Link to="/signup" className={styles.switchLink}>
            Create a free account
          </Link>
        </p>
      </section>

      <aside className={styles.sideSpotlight} aria-hidden="true">
        <PolaroidCard
          tilt="right"
          tapeColor="butter"
          tint="pink"
          caption="Every surprise stays private until you hit publish."
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <span style={{ fontSize: '2rem' }}>✨💌</span>
            <h2 style={{ fontSize: '1.45rem' }}>Your projects, safely saved</h2>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.95rem' }}>
              Keep drafts for milestones, thank-yous, or just-because notes and preview
              the exact recipient experience anytime.
            </p>
          </div>
        </PolaroidCard>
      </aside>
    </div>
  );
}
