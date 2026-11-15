/**
 * Set when a reading was opened from the spread (so the stack has the spread right under it).
 * Module state on purpose: a reload clears it, and then back goes to the spread by replace.
 */
let fromSpread = false;

export const markFromSpread = () => {
  fromSpread = true;
};
export const cameFromSpread = () => fromSpread;
