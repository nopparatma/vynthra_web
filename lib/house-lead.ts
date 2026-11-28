import { splitLead } from './reading-lead';
import { sanitizeReading } from './sanitize';

export function leadTextOf(reading: string | null): string | null {
  if (reading === null) return null;
  const { lead } = splitLead(sanitizeReading(reading));
  if (lead === null) return null;
  const text = new DOMParser().parseFromString(lead, 'text/html').body.textContent?.replace(/\s+/g, ' ').trim();
  return text || null;
}

export function leadHtmlOf(reading: string | null): string | null {
  return reading === null ? null : splitLead(sanitizeReading(reading)).lead;
}
