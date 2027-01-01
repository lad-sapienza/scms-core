import { zoteroHeaders } from './zoteroHeaders';

export interface ZoteroStats {
  /** Top-level items in the library (attachments and notes excluded) */
  total: number;
  /** Distinct top-level items carrying at least one georeferenced tag */
  georeferenced: number;
}

// Tags OR-ed in a single request: keeps the URL well within server limits
const TAGS_PER_REQUEST = 50;

/**
 * Counts items, not tag occurrences: an item with several place tags counts once.
 * `format=keys` returns every matching key in one response, without pagination.
 */
export async function fetchZoteroStats(
  groupId: number,
  geoTags: string[],
  apiKey?: string
): Promise<ZoteroStats> {
  const base = `https://api.zotero.org/groups/${groupId}/items/top`;

  async function request(query: string) {
    const resp = await fetch(`${base}?${query}`, { headers: zoteroHeaders(apiKey) });
    if (!resp.ok) throw new Error(`Zotero API error: ${resp.status} ${resp.statusText}`);
    return resp;
  }

  const totalResp = await request('limit=1');
  const total = Number(totalResp.headers.get('Total-Results') ?? NaN);
  if (Number.isNaN(total)) throw new Error('Missing Total-Results header');

  const keys = new Set<string>();
  // One request at a time, to stay friendly with the API rate limits
  for (let i = 0; i < geoTags.length; i += TAGS_PER_REQUEST) {
    const tags = geoTags.slice(i, i + TAGS_PER_REQUEST).join(' || ');
    const resp = await request(`format=keys&tag=${encodeURIComponent(tags)}`);
    for (const key of (await resp.text()).split(/\s+/)) {
      if (key) keys.add(key);
    }
  }

  return { total, georeferenced: keys.size };
}
