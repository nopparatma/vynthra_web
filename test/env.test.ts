import { describe, expect, it } from 'vitest';
import { versionLabel } from '@/lib/env';

describe('versionLabel', () => {
  it('marks dev builds', () => {
    expect(versionLabel('1.2.3', 'dev')).toBe('Version 1.2.3 (dev)');
  });
  it('leaves prod unmarked', () => {
    expect(versionLabel('1.2.3', 'prod')).toBe('Version 1.2.3');
  });
  it('marks local builds', () => {
    expect(versionLabel('1.2.0', 'local')).toBe('Version 1.2.0 (local)');
  });
});
