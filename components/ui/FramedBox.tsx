import styles from './FramedBox.module.css';

/** A panel with a double gold frame. */
export default function FramedBox({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={className ? `${styles.box} ${className}` : styles.box}>{children}</div>;
}
