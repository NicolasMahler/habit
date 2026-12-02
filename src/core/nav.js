// Page stack for the shell. A page: { type: 'chore'|'habit', id, from: tab name, parent: page|null }.
export const navOpen = (page, type, id, tab) => ({ type, id, from: page ? page.from : tab, parent: page });
export const navBack = (page) => page?.parent ?? null;

// Ticking reorders the list at once, so a quick second tap could land on the row that slid
// under the finger. Returns ok(): true unless the last accepted tap was under ms ago.
export function tapGuard(ms, clock = Date.now) {
  let last = -Infinity;
  return () => {
    const t = clock();
    if (t - last < ms) return false;
    last = t;
    return true;
  };
}
