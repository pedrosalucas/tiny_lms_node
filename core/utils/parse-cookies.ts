export function parseCookies(cookieHeader: string | undefined) {
  const cookies: Record<string, string | undefined> = {};
  
  if (!cookieHeader) return cookies;

  const cookiePairs = cookieHeader.split(';');

  for (const segment of cookiePairs) {
    const pair = segment.trim();

    if (!pair) continue;

    const indexSeparator = pair.indexOf('=');

    const key = indexSeparator === -1 ? pair : pair.slice(0, indexSeparator).trim();

    if (!key) continue;

    const value = indexSeparator === -1 ? '' : pair.slice(indexSeparator + 1).trim();
    cookies[key] = value;
  };

  return cookies;
};
