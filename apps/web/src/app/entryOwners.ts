// Which manager saw each history entry of this tab. Browser history cannot be edited, so
// an entry's filters are dropped when another manager returns to it. Kept as long as the
// history it describes: through reloads, until the tab closes. User IDs only.
const KEY = 'inventory-history-owners';
// Browsers keep about 50 entries; older records are of no use.
const LIMIT = 100;

type Owners = [entry: string, user: string][];

// Without usable storage, the manager held in memory still covers the current page.
function read(): Owners {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
    return Array.isArray(stored) ? (stored.filter(Array.isArray) as Owners) : [];
  } catch {
    return [];
  }
}

export const ownerOf = (entry: string) => new Map(read()).get(entry);

export function claimEntry(entry: string, user: string): void {
  const others = read().filter(([known]) => known !== entry);
  try {
    const kept = [...others, [entry, user]].slice(-LIMIT);
    sessionStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // Storage is full or refused; nothing else depends on this record.
  }
}

/**
 * An address loaded directly has no entry key, and all such entries would pass for one.
 * Called before the router starts, which keeps the key it finds.
 */
export function nameLoadedEntry(): void {
  if (window.history.state === null) {
    window.history.replaceState({ key: crypto.randomUUID() }, '');
  }
}
