/**
 * Bump when portraits are re-rendered.
 *
 * The files keep their names, so browsers - and Vercel's immutable asset cache - will
 * happily serve the old picture forever. Anyone who already visited would keep seeing
 * the version we replaced, which is how a fixed image stays broken for the people who
 * saw it broken first.
 *
 * Its own file because next.config.ts reads it too: the image optimiser only accepts
 * the exact `?v=` value listed there, so the two must never disagree.
 */
export const AVATAR_VERSION = '5'
