const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
const authority = /^(?:[a-z0-9][a-z0-9.-]*|\[[0-9a-f:.]+\])(?::[0-9]{1,5})?$/i;

export function publicShowOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = request.headers.get("host");
  // The local Next server can put its own hostname in request.url.
  if (localHosts.has(url.hostname) && host && authority.test(host)) {
    try { return new URL(url.protocol + "//" + host).origin; } catch { /* Fall back to the request URL. */ }
  }
  return url.origin;
}
