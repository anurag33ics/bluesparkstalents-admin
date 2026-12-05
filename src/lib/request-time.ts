import "server-only";

/**
 * The moment this request is being rendered. Server Components render once per
 * request, so reading the clock here is stable; they pass the value down as a
 * `now` prop so client components format relative times identically on the
 * server and during hydration.
 */
export function requestTime() {
  return Date.now();
}
