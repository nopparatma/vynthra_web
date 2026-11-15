/**
 * Whether the history entry right under the current one is the spread. Readings are pushed from
 * the spread and then replace one another (the pager) and finally the end screen, so while this is
 * set, going back to the spread is router.back() and leaves no duplicate spread entry.
 *
 * Module state on purpose: a reload (a deep link into a reading or the end) clears it, and then
 * the way back to the spread is a replace. The spread clears it each time it is shown (mount, and
 * Activity show), so a stale flag from an earlier visit never makes back() leave the ritual.
 */
let spreadBelow = false;

/** The spread is on screen: nothing is above it. */
export const markOnSpread = () => {
  spreadBelow = false;
};
/** About to push a reading on top of the spread. */
export const markFromSpread = () => {
  spreadBelow = true;
};
export const cameFromSpread = () => spreadBelow;
