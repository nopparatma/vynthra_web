'use client';

import { useState } from 'react';
import type { Card } from '@/lib/types';
import styles from './CardFace.module.css';

interface Props {
  card: Card;
  radius?: number;
  starSize?: number;
}

export default function CardFace({ card, radius = 6, starSize = 20 }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const name = card.name?.th ?? '';
  const url = card.imageUrl ?? '';

  if (url && failedUrl !== url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={styles.image}
        style={{ borderRadius: radius }}
        src={url}
        alt={name}
        draggable={false}
        onError={() => setFailedUrl(url)}
      />
    );
  }
  return (
    <div className={styles.fallback} style={{ borderRadius: radius }} role="img" aria-label={name}>
      <div className={styles.content}>
        <svg width={starSize} height={starSize} viewBox="0 0 24 24" fill="#b8892e" aria-hidden="true">
          <path d="M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z" />
        </svg>
        {name && <span className={styles.name}>{name}</span>}
      </div>
    </div>
  );
}
