const headers = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
  "Content-Type": "text/html; charset=utf-8",
};

export function GET() {
  return new Response(
    '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Página retirada | UnderTango Club</title></head><body><main><h1>Esta página ya no está disponible</h1><p><a href="/">Volver a UnderTango Club</a></p></main></body></html>',
    { status: 410, headers },
  );
}

export function HEAD() {
  return new Response(null, { status: 410, headers });
}
