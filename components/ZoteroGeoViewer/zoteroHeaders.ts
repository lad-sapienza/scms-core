/**
 * Headers for Zotero API requests. The key is sent as a header, not as a
 * `?key=` query parameter, so that it stays out of URLs and server logs.
 */
export function zoteroHeaders(apiKey?: string): Record<string, string> {
  return {
    Accept: 'application/json',
    ...(apiKey ? { 'Zotero-API-Key': apiKey } : {}),
  };
}
