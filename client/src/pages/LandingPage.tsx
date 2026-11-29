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
            <span>Personal Birthday Experiences</span>
          </Badge>
          <h1 className={styles.headline}>
            Turn shared memories into an unforgettable birthday surprise.
          </h1>
          <p className={styles.subheadline}>
            Build a private, playful digital keepsake filled with Polaroid snapshots,
            inside jokes, interactive Q&amp;A, a dedicated song, and a secret message
            revealed just for them.
          </p>
          <div className={styles.ctaRow}>
            <Link to="/signup">
              <Button variant="primary" size="lg">
                Create Your First Surprise
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="ghost" size="lg">
                I Already Have an Account
              </Button>
            </Link>
          </div>
          <div className={styles.trustNotes}>
            <span>
              <Lock size={15} /> Private shareable links
            </span>
            <span>
              <Heart size={15} /> Unlimited independent projects
            </span>
          </div>
        </div>

        <div className={styles.polaroidStack} aria-hidden="true">
          <PolaroidCard
            tilt="left"
            tapeColor="pink"
            tint="butter"
            caption="Happy 25th, Maya!"
            className={styles.heroCardPrimary}
          >
            <div className={styles.mockSnapshot}>
              <span className={styles.mockEmoji}>🎂✨</span>
              <p className={styles.mockQuote}>
                &ldquo;Six years of iced coffee runs, midnight playlists, and cheering each
                other on.&rdquo;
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
              <span>Dedicated Birthday Soundtrack</span>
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
          <h3>Inside Jokes &amp; Q&amp;A</h3>
          <p>
            Capture funny incidents, friendship facts, and playful trivia questions only
            the two of you understand.
          </p>
        </div>
        <div className={styles.featureCard}>
          <span className={`${styles.featureIcon} ${styles.iconButter}`}>
            <Lock size={22} />
          </span>
          <h3>Private Link Reveal</h3>
          <p>
            Work at your own pace in Draft mode, preview the recipient view anytime, and
            publish a private link when ready.
          </p>
        </div>
      </section>
    </div>
  );
}
