import { Heart, Sparkles, Star } from 'lucide-react';
import type { BackgroundAnimationType } from '../../utils/themeConfig';
import styles from './ExperienceBackground.module.css';

interface ExperienceBackgroundProps {
  animationType: BackgroundAnimationType;
}

const ITEMS = [
  { left: '6%', top: '12%', delay: '0s', duration: '11s', scale: 1 },
  { left: '16%', top: '68%', delay: '1.6s', duration: '13s', scale: 0.85 },
  { left: '28%', top: '28%', delay: '0.8s', duration: '10s', scale: 1.1 },
  { left: '42%', top: '80%', delay: '2.4s', duration: '14s', scale: 0.9 },
  { left: '56%', top: '18%', delay: '1.2s', duration: '12s', scale: 1.05 },
  { left: '68%', top: '62%', delay: '0.4s', duration: '11.5s', scale: 0.8 },
  { left: '80%', top: '24%', delay: '2.1s', duration: '13.5s', scale: 1.1 },
  { left: '90%', top: '74%', delay: '1.1s', duration: '10.5s', scale: 0.9 },
  { left: '11%', top: '44%', delay: '2.8s', duration: '12.5s', scale: 0.78 },
  { left: '74%', top: '42%', delay: '0.5s', duration: '14.5s', scale: 0.95 },
] as const;

export function ExperienceBackground({ animationType }: ExperienceBackgroundProps) {
  return (
    <div
      className={`${styles.layer} ${styles[animationType]}`}
      data-animation-type={animationType}
      aria-hidden="true"
    >
      <div className={styles.glowOrbOne} />
      <div className={styles.glowOrbTwo} />

      {ITEMS.map((item, idx) => (
        <span
          key={idx}
          className={styles.particle}
          style={{
            left: item.left,
            top: item.top,
            animationDelay: item.delay,
            animationDuration: item.duration,
            transform: `scale(${item.scale})`,
          }}
        >
          {animationType === 'floating-hearts' ? (
            <Heart size={idx % 2 === 0 ? 18 : 13} fill="currentColor" />
          ) : animationType === 'floating-petals' ? (
            <span className={styles.petalShape} />
          ) : animationType === 'stars-doodles' ? (
            idx % 2 === 0 ? (
              <Star size={16} fill="currentColor" />
            ) : (
              <Sparkles size={15} />
            )
          ) : idx % 2 === 0 ? (
            <Sparkles size={16} />
          ) : (
            <span className={styles.glowDot} />
          )}
        </span>
      ))}
    </div>
  );
}
