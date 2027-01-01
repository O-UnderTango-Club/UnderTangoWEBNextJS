// The fragment travels with the calendar entry, never in the HTTP request.
export function planLink({symbols, meaning, alias, goals}) {
  const data = [symbols, meaning, alias, goals.map(g => [g.icon, g.text])];
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const token = btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  return "https://www.undertangoclub.com/2027#plan=v1." + token;
}

export function readLink(hash) {
  if (hash.length > 16384 || !/^#plan=v1\.[a-zA-Z0-9_-]+$/.test(hash)) throw Error();
  const raw = atob(hash.slice(9).replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
  const [symbols, meaning, alias, rows] = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes));
  return {symbols, meaning, alias, goals:rows.map(([icon,text]) => ({icon,text}))};
}
