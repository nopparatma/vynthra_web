// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { sanitizeReading } from '@/lib/sanitize';

describe('sanitizeReading', () => {
  it('removes scripts, handlers, javascript urls, iframes, style and onclick', () => {
    const dirty =
      '<script>alert(1)</script><img src=x onerror="alert(1)">' +
      '<a href="javascript:alert(1)">a</a><iframe src="https://e.com"></iframe>' +
      '<p style="color:red" onclick="x()">t</p>';
    const out = sanitizeReading(dirty);
    expect(out).not.toMatch(/script|onerror|javascript:|iframe|style=|onclick|<img|<a /i);
    expect(out).toContain('<p>t</p>');
  });

  it('keeps allowed tags and class', () => {
    const html = '<h3 class="x">หัว</h3><ul><li><strong>ก</strong></li></ul>';
    expect(sanitizeReading(html)).toBe(html);
  });

  it('keeps div.header so CSS can hide it', () => {
    expect(sanitizeReading('<div class="header">x</div>')).toBe('<div class="header">x</div>');
  });

  it('keeps class lead and drops handlers and scripts around it', () => {
    expect(sanitizeReading('<p class="lead" onclick="x()">ก</p><script>1</script>')).toBe('<p class="lead">ก</p>');
  });
});
