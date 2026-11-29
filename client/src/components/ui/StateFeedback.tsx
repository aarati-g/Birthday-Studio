import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import styles from './StateFeedback.module.css';

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className={styles.loadingBox} role="status" aria-live="polite">
      <div className={styles.dots} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <p className={styles.loadingText}>{message}</p>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.emptyBox}>
      <div className={styles.emptyIcon} aria-hidden="true">
        {icon}
      </div>
      <h3 className={styles.emptyTitle}>{title}</h3>
      <p className={styles.emptyDesc}>{description}</p>
      {action && <div className={styles.emptyAction}>{action}</div>}
    </div>
  );
}

export function ErrorBanner({
  message,
  action,
}: {
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.errorBanner} role="alert">
      <div className={styles.errorContent}>
        <AlertCircle size={20} className={styles.errorIcon} />
        <span>{message}</span>
      </div>
      {action}
    </div>
  );
}
