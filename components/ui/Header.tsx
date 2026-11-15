import styles from './Header.module.css';

interface Props {
  title: string;
  onBack?: () => void;
}

/** Screen title with a back arrow, sitting under the status bar (Flutter VyHeader). */
export default function Header({ title, onBack }: Props) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      <button type="button" className={styles.back} aria-label="ย้อนกลับ" onClick={onBack}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </header>
  );
}
