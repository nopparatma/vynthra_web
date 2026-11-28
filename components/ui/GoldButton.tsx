import styles from './GoldButton.module.css';

interface Props {
  onClick?: () => void;
  children: React.ReactNode;
}

/** The one action that moves the reading forward: solid gold. */
export default function GoldButton({ onClick, children }: Props) {
  return (
    <button type="button" className={styles.button} onClick={onClick}>
      {children}
    </button>
  );
}
