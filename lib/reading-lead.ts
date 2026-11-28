export function splitLead(html: string): { lead: string | null; body: string } {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const el = doc.body.querySelector('.lead');
  if (!el) return { lead: null, body: html };
  const lead = el.innerHTML;
  el.remove();
  const body = doc.body.innerHTML;
  return el.textContent?.trim() ? { lead, body } : { lead: null, body };
}
