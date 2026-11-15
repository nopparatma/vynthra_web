import DOMPurify from 'dompurify';

const ALLOWED_TAGS = ['h1', 'h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'br', 'div', 'span'];

/** Client-side only: DOMPurify needs a DOM. */
export function sanitizeReading(html: string): string {
  return DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR: ['class'] });
}
