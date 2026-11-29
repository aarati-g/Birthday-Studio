import type { ReactNode } from 'react';
import styles from './Badge.module.css';

export type BadgeTone = 'pink' | 'lavender' | 'butter' | 'peach' | 'mint' | 'neutral';

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: BadgeTone;
  children: ReactNode;
}) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>;
}
