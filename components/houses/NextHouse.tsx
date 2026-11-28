import Link from 'next/link';
import CardFace from '@/components/cards/CardFace';
import FramedBox from '@/components/ui/FramedBox';
import type { Card } from '@/lib/types';
import styles from './NextHouse.module.css';

interface Props {
  href: string;
  label: string;
  name?: string;
  about?: string;
  card?: Card;
}

export default function NextHouse({ href, label, name, about, card }: Props) {
  return (
    <Link href={href} prefetch={false} className={styles.link}>
      <FramedBox className={styles.box}>
        {card && (
          <div className={styles.image}>
            <CardFace card={card} radius={8} starSize={16} />
          </div>
        )}
        <div className={styles.text}>
          <span className={styles.label}>{label}</span>
          {name && <span className={styles.name}>{name}</span>}
          {about && <span className={styles.about}>{about}</span>}
        </div>
        <svg className={styles.chevron} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </FramedBox>
    </Link>
  );
}
