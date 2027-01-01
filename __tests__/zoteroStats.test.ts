import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchZoteroStats } from '../components/ZoteroGeoViewer/zoteroStats';

afterEach(() => vi.unstubAllGlobals());

describe('fetchZoteroStats', () => {
  it('counts each item once, even when it matches tags in different requests', async () => {
    const tags = Array.from({ length: 51 }, (_, i) => `@Place ${i}`);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response('[]', { headers: { 'Total-Results': '10' } }))
      .mockResolvedValueOnce(new Response('AAAA\nBBBB\n'))
      .mockResolvedValueOnce(new Response('BBBB\nCCCC\n'));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchZoteroStats(1, tags, 'secret')).resolves.toEqual({ total: 10, georeferenced: 3 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    for (const [url, init] of fetchMock.mock.calls) {
      expect(url).toContain('/groups/1/items/top?');
      expect(url).not.toContain('secret');
      expect(init.headers['Zotero-API-Key']).toBe('secret');
    }
  });

  it('fails on an API error and sends no key header without a key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status: 403, statusText: 'Forbidden' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchZoteroStats(1, [])).rejects.toThrow('403');
    expect(fetchMock.mock.calls[0][1].headers).not.toHaveProperty('Zotero-API-Key');
  });
});
