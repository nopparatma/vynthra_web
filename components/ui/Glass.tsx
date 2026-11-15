import styles from './Glass.module.css';

interface Props {
  radius?: number;
  padding?: string;
  tint?: number;
  className?: string;
  children?: React.ReactNode;
}

/** Frosted glass surface (Flutter VyGlass: blur 18, radius 28, tint 0.07, white 0.2 border). */
export default function Glass({ radius = 28, padding = '0', tint = 0.07, className, children }: Props) {
  return (
    <div
      className={`${styles.glass}${className ? ` ${className}` : ''}`}
      style={{ borderRadius: radius, padding, background: `rgba(255, 255, 255, ${tint})` }}
    >
      {children}
    </div>
  );
}
