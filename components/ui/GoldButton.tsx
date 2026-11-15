import styles from './GoldButton.module.css';

interface Props {
  label: string;
  onPressed?: () => void;
}

/** The one action that moves the reading forward: solid gold. */
export default function GoldButton({ label, onPressed }: Props) {
  return (
    <button type="button" className={styles.button} onClick={onPressed}>
      {label}
    </button>
  );
}
