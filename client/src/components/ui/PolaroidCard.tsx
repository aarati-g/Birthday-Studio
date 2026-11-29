import type { ReactNode } from 'react';
import styles from './PolaroidCard.module.css';

export type TapeColor = 'pink' | 'lavender' | 'butter';

interface PolaroidCardProps {
  tilt?: 'left' | 'right' | 'none';
  tapeColor?: TapeColor;
  tint?: 'pink' | 'lavender' | 'butter';
  caption?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function PolaroidCard({
  tilt = 'none',
  tapeColor = 'butter',
  tint = 'pink',
  caption,
  children,
  footer,
  className = '',
}: PolaroidCardProps) {
  return (
    <article
      className={`${styles.polaroid} ${styles[`tilt-${tilt}`]} ${className}`}
    >
      <span
        className={`${styles.tape} ${styles[`tape-${tapeColor}`]}`}
        aria-hidden="true"
      />
      <div className={`${styles.frame} ${styles[`tint-${tint}`]}`}>{children}</div>
      {(caption || footer) && (
        <div className={styles.bottomArea}>
          {caption && <p className={styles.caption}>{caption}</p>}
          {footer}
        </div>
      )}
    </article>
  );
}
