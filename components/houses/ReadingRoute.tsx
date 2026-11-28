'use client';

import { useCallback } from 'react';
import { leadTextOf } from '@/lib/house-lead';
import { singleSpec } from '@/lib/share-image';
import ReadingPage from './ReadingPage';
import { useRitual } from './RitualProvider';
import { useShareImage } from './useShareImage';

/** The reading page with its "บันทึกภาพไพ่ใบนี้" button wired to the share picture. */
export default function ReadingRoute() {
  const { ritual, state } = useRitual();
  const { run, error } = useShareImage();

  const onSaveImage = useCallback(
    (house: number) => {
      if (!ritual || !state) return;
      const spec = singleSpec(state, house, leadTextOf(ritual.reading(house)), location.host);
      void run('save', spec, `vynthra-house-${house + 1}.png`);
    },
    [ritual, state, run],
  );

  return <ReadingPage onSaveImage={onSaveImage} saveError={error} />;
}
