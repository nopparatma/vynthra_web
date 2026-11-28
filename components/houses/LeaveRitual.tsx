'use client';

import { useEffect } from 'react';
import { RITUAL_KEY } from '@/lib/ritual/snapshot';
import { safeStore } from '@/lib/ritual/storage';

export default function LeaveRitual() {
  useEffect(() => {
    safeStore(() => sessionStorage).remove(RITUAL_KEY);
  }, []);
  return null;
}
