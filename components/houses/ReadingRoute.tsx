'use client';

import { useParams } from 'next/navigation';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { leadTextOf } from '@/lib/house-lead';
import { isRevealed } from '@/lib/ritual/engine';
import { parseHouseNumber } from '@/lib/ritual/houses';
import { singleSpec } from '@/lib/share-image';
import ReadingPage from './ReadingPage';
import { useRitual } from './RitualProvider';
import { useShareImage } from './useShareImage';

const noSubscribe = () => () => {};
const currentHost = () => location.host;
const noHost = () => '';

/** The reading page with its "บันทึกภาพไพ่ใบนี้" button wired to the share picture (drawn once the reading is ready). */
export default function ReadingRoute() {
  const { n } = useParams<{ n: string }>();
  const { ritual, state } = useRitual();
  const host = useSyncExternalStore(noSubscribe, currentHost, noHost);
  const i = parseHouseNumber(n ?? '');

  const spec =
    ritual && state && i !== null && state.phase === 'open' && isRevealed(state, i) && state.ready[i]
      ? singleSpec(state, i, leadTextOf(ritual.reading(i)), host)
      : null;
  const { run, error, reset } = useShareImage(spec);

  // another house: the old message does not belong to it
  useEffect(() => {
    reset();
  }, [i, reset]);

  const onSaveImage = useCallback(
    (house: number) => {
      if (!ritual || !state) return;
      void run('save', `vynthra-house-${house + 1}.png`, singleSpec(state, house, leadTextOf(ritual.reading(house)), location.host));
    },
    [ritual, state, run],
  );

  return <ReadingPage onSaveImage={onSaveImage} saveError={error} />;
}
