import { splitLead } from './reading-lead';
import { sanitizeReading } from './sanitize';

/** The sanitized lead of a stored reading as plain text, or null when there is none. Browser only. */
export function leadTextOf(reading: string | null): string | null {
  if (reading === null) return null;
  const { lead } = splitLead(sanitizeReading(reading));
  if (lead === null) return null;
  const text = new DOMParser().parseFromString(lead, 'text/html').body.textContent?.replace(/\s+/g, ' ').trim();
  return text || null;
}

/** The sanitized lead of a stored reading as html for display, or null. */
export function leadHtmlOf(reading: string | null): string | null {
  return reading === null ? null : splitLead(sanitizeReading(reading)).lead;
}
