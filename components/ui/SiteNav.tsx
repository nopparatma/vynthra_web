import Link from 'next/link';
import styles from './SiteNav.module.css';

export type SiteNavRight = { label: string } | { label: string; href: string };

/** Top bar of the pages under /houses: the logo and name link home, a badge or link sits on the right. */
export default function SiteNav({ right }: { right: SiteNavRight }) {
  return (
    <nav className={styles.nav}>
      <Link href="/" prefetch={false} className={styles.brand}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/vynthra_logo.png" width={34} height={34} alt="" />
        <span className={styles.name}>Vynthra</span>
      </Link>
      {'href' in right ? (
        <Link href={right.href} prefetch={false} className={styles.right}>
          {right.label}
        </Link>
      ) : (
        <span className={styles.right}>{right.label}</span>
      )}
    </nav>
  );
}
