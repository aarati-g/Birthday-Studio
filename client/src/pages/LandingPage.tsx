import { Link, Navigate } from 'react-router-dom';
import { Heart, Lock, Music, Sparkles, Camera, MessageCircleHeart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { PolaroidCard } from '../components/ui/PolaroidCard';
import styles from './LandingPage.module.css';

export function LandingPage() {
  const { isAuthenticated, isLoading } = useAuth();

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className={styles.page}>
      <section className={`${styles.hero} reveal-up`}>
        <div className={styles.heroCopy}>
          <Badge tone="butter">
            <Sparkles size={14} />
            <span>Personal Digital Keepsakes</span>
          </Badge>
          <h1 className={styles.headline}>
            Make Someone Feel Special. Anytime. Anywhere.
          </h1>
          <p className={styles.subheadline}>
            Create beautiful, personal surprises filled with memories, messages, music and
            moments that matter — for any occasion, or simply just because.
          </p>
          <div className={styles.ctaRow}>
            <Link to="/signup" className={styles.ctaLink}>
              <Button variant="primary" size="lg" fullWidth>
                Create Your First Surprise
              </Button>
            </Link>
            <Link to="/login" className={styles.ctaLink}>
              <Button variant="ghost" size="lg" fullWidth>
                I Already Have an Account
              </Button>
            </Link>
          </div>
          <div className={styles.trustNotes}>
            <span>
              <Lock size={15} /> Private shareable links
            </span>
            <span>
              <Heart size={15} /> For any occasion or just because
            </span>
          </div>
        </div>

        <div className={styles.polaroidStack} aria-hidden="true">
          <PolaroidCard
            tilt="left"
            tapeColor="pink"
            tint="butter"
            caption="Just because you mean so much!"
            className={styles.heroCardPrimary}
          >
            <div className={styles.mockSnapshot}>
              <span className={styles.mockEmoji}>💌✨</span>
              <p className={styles.mockQuote}>
                &ldquo;Six years of coffee runs, late-night playlists, and showing up for
                each other when it mattered most.&rdquo;
              </p>
            </div>
          </PolaroidCard>
          <PolaroidCard
            tilt="right"
            tapeColor="lavender"
            tint="lavender"
            caption="Press play on track #1"
            className={styles.heroCardSecondary}
          >
            <div className={styles.mockMiniRow}>
              <Music size={22} />
              <span>Dedicated Keepsake Soundtrack</span>
            </div>
          </PolaroidCard>
        </div>
      </section>

      <section className={styles.features}>
        <div className={styles.featureCard}>
          <span className={`${styles.featureIcon} ${styles.iconPink}`}>
            <Camera size={22} />
          </span>
          <h3>Polaroid Memories</h3>
          <p>
            Curate favorite photos and handwritten captions in a warm, tactile layout
            made to feel like a real scrapbook.
          </p>
        </div>
        <div className={styles.featureCard}>
          <span className={`${styles.featureIcon} ${styles.iconLavender}`}>
            <MessageCircleHeart size={22} />
          </span>
          <h3>Inside Jokes &amp; Quiz</h3>
          <p>
            Capture funny incidents, shared facts, and playful trivia questions only the
            two of you understand.
          </p>
        </div>
        <div className={styles.featureCard}>
          <span className={`${styles.featureIcon} ${styles.iconButter}`}>
            <Lock size={22} />
          </span>
          <h3>Private Link Reveal</h3>
          <p>
            Work at your own pace in Draft mode, preview the recipient view anytime, and
            share a private link whenever you&apos;re ready.
          </p>
        </div>
      </section>
    </div>
  );
}
