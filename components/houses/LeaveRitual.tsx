'use client';

import { useEffect } from 'react';
import { RITUAL_KEY } from '@/lib/ritual/snapshot';
import { safeStore } from '@/lib/ritual/storage';

/**
 * Reaching home always means the ritual is over. The browser back button from the spread lands
 * here (the start screen was replaced), outside the houses layout, so the stored ritual is dropped here.
 */
export default function LeaveRitual() {
  useEffect(() => {
    safeStore(() => sessionStorage).remove(RITUAL_KEY);
  }, []);
  return null;
}
