import Link from 'next/link';
import styles from './GoldButton.module.css';

interface Props {
  href: string;
  /** Adds a right arrow after the label. */
  arrow?: boolean;
  children: React.ReactNode;
}

/** A link that looks like GoldButton. */
export default function GoldLink({ href, arrow = false, children }: Props) {
  return (
    <Link href={href} prefetch={false} className={styles.button}>
      {children}
      {arrow && (
        <svg className={styles.arrow} width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </Link>
  );
}
