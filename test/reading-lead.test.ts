// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { splitLead } from '../lib/reading-lead';

describe('splitLead', () => {
  it('takes the lead out of the body', () => {
    expect(splitLead('<p class="lead">ก</p><p>ข</p>')).toEqual({ lead: 'ก', body: '<p>ข</p>' });
  });

  it('keeps inline markup inside the lead', () => {
    expect(splitLead('<p class="lead">ก <strong>ข</strong></p><p>ค</p>')).toEqual({
      lead: 'ก <strong>ข</strong>',
      body: '<p>ค</p>',
    });
  });

  it('returns the html untouched when there is no lead', () => {
    const html = '<h3>หัว</h3><p>ข</p>';
    expect(splitLead(html)).toEqual({ lead: null, body: html });
  });

  it('uses the first of several leads and leaves the others in the body', () => {
    expect(splitLead('<p class="lead">ก</p><p>ข</p><p class="lead">ค</p>')).toEqual({
      lead: 'ก',
      body: '<p>ข</p><p class="lead">ค</p>',
    });
  });

  it('treats an empty or blank lead as none and drops the empty element', () => {
    expect(splitLead('<p class="lead"></p><p>ข</p>')).toEqual({ lead: null, body: '<p>ข</p>' });
    expect(splitLead('<p class="lead">  \n </p><p>ข</p>')).toEqual({ lead: null, body: '<p>ข</p>' });
  });

  it('finds a lead nested in a div', () => {
    expect(splitLead('<div><p class="lead">ก</p><p>ข</p></div>')).toEqual({
      lead: 'ก',
      body: '<div><p>ข</p></div>',
    });
  });

  it('handles empty input', () => {
    expect(splitLead('')).toEqual({ lead: null, body: '' });
  });
});
