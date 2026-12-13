const headers = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
  "Content-Type": "application/json; charset=utf-8",
};

export function GET() {
  return new Response(JSON.stringify({ error: "Página retirada" }), {
    status: 410,
    headers,
  });
}

export function HEAD() {
  return new Response(null, { status: 410, headers });
}
