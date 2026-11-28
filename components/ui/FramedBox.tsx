import styles from './FramedBox.module.css';

export default function FramedBox({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={className ? `${styles.box} ${className}` : styles.box}>{children}</div>;
}
