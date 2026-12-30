import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const API = "https://api.mercadopago.com/v1/orders";
const PRICE = "4500.00"; // Importe de simulación, no corresponde a una oferta real.
const TITLE = "PRUEBA · Tango en 7 días";
const COOKIE = "__Host-ut-shop-test";
const TTL = 60 * 60 * 24;
const NO_CACHE = {
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self' https://www.mercadopago.com.ar; base-uri 'none'; frame-ancestors 'none'",
};

type Receipt = { id: string; reference: string; expiresAt: number };
type Order = {
  id?: string; type?: string; status?: string; status_detail?: string;
  external_reference?: string; total_amount?: string; total_paid_amount?: string;
  currency?: string; country_code?: string; user_id?: string; checkout_url?: string;
};

function config() {
  if (process.env.VERCEL_ENV !== "preview" || process.env.MP_SHOP_TEST_ENABLED !== "1") return null;
  const token = process.env.MP_SHOP_TEST_ACCESS_TOKEN;
  const seller = process.env.MP_SHOP_TEST_SELLER_ID;
  const host = process.env.VERCEL_URL;
  if (!token || !seller || !host || !/^[a-z0-9-]+\.vercel\.app$/i.test(host)) return null;
  return { token, seller, origin: "https://" + host, url: "https://" + host + "/api/tienda" };
}

function mac(token: string, payload: string) {
  // La llave de firma se deriva con separación de dominio de la credencial privada de prueba.
  const signing = createHmac("sha256", token).update("under-tango-shop-test-receipt-v1").digest();
  return createHmac("sha256", signing).update(payload).digest("base64url");
}

function seal(token: string, receipt: Receipt) {
  const payload = Buffer.from(JSON.stringify(receipt), "utf8").toString("base64url");
  return payload + "." + mac(token, payload);
}

function unseal(token: string, value?: string): Receipt | null {
  if (!value || value.length > 1024) return null;
  const parts = value.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = mac(token, payload);
  if (!/^[A-Za-z0-9_-]{43}$/.test(sig) || sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const r = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Receipt;
    if (!/^ORDTST[A-Z0-9]{12,80}$/.test(r.id) || !/^ut-test-[a-f0-9-]{36}$/.test(r.reference)) return null;
    if (!Number.isSafeInteger(r.expiresAt) || r.expiresAt < Date.now()) return null;
    return r;
  } catch { return null; }
}

function html(status: number, title: string, message: string, action = "") {
  return new NextResponse(
    '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title><style>body{font:17px/1.6 system-ui,sans-serif;background:#101a17;color:#f2f6f4;margin:0;padding:6vw}main{max-width:680px;margin:5vh auto;border:1px solid #3b5147;padding:29px;border-radius:18px;background:#172820}h1{font-size:clamp(1.6rem,5vw,2.4rem);line-height:1.2}button,a.action{display:inline-block;background:#91e4bc;color:#071b12;border:0;border-radius:8px;padding:14px 20px;font-weight:700;text-decoration:none}a{color:#91e4bc}small{color:#bfd3c5}</style></head><body><main><small>Ø UnderTango Club · Entorno de prueba</small><h1>' + title + '</h1><p>' + message + '</p>' + action + '<p><a href="/tienda">Volver al catálogo</a></p></main></body></html>',
    { status, headers: { ...NO_CACHE, "Content-Type": "text/html; charset=utf-8" } },
  );
}

function disabled() {
  return new NextResponse("No disponible", { status: 404, headers: NO_CACHE });
}

function currencyAmount(value: unknown) {
  if (typeof value !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, frac = ""] = value.split(".");
  const n = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return Number.isSafeInteger(n) ? n : null;
}

function validOrder(order: Order, r: Receipt, seller: string) {
  return order.id === r.id && order.external_reference === r.reference &&
    order.type === "online" && String(order.user_id) === seller &&
    order.currency === "ARS" && order.country_code === "ARG" &&
    currencyAmount(order.total_amount) === currencyAmount(PRICE);
}

async function loadOrder(token: string, id: string): Promise<Order | null> {
  const response = await fetch(API + "/" + encodeURIComponent(id), {
    cache: "no-store", headers: { Authorization: "Bearer " + token, Accept: "application/json" },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) return null;
  return await response.json() as Order;
}

export async function POST(request: NextRequest) {
  const cfg = config();
  if (!cfg) return disabled();
  if (request.headers.get("origin") !== cfg.origin || request.nextUrl.origin !== cfg.origin) {
    return html(403, "Solicitud no válida", "Volvé a la página de prueba y comenzá desde allí.");
  }
  try {
    const idempotency = randomUUID();
    const reference = "ut-test-" + idempotency;
    const response = await fetch(API, {
      method: "POST",
      headers: { Authorization: "Bearer " + cfg.token, Accept: "application/json", "Content-Type": "application/json", "X-Idempotency-Key": idempotency },
      body: JSON.stringify({
        type: "online", processing_mode: "manual", total_amount: PRICE, external_reference: reference,
        description: TITLE, items: [{ title: TITLE, quantity: 1, unit_price: PRICE }],
        config: { online: { success_url: cfg.url, failure_url: cfg.url, pending_url: cfg.url, auto_return: "all" } },
      }),
      cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      // Diagnóstico mínimo: nunca se registra el cuerpo, la cabecera Authorization ni credenciales.
      console.warn("MP sandbox order creation rejected", { status: response.status });
      return html(502, "No se pudo crear la orden", "Mercado Pago no confirmó una orden de prueba. Intentá nuevamente.");
    }
    const order = await response.json() as Order;
    if (!order.id || !/^ORDTST[A-Z0-9]{12,80}$/.test(order.id) || !order.checkout_url) {
      return html(502, "Orden no válida", "No se detectó una orden del entorno de prueba. No se redirigirá a ningún cobro.");
    }
    const r: Receipt = { id: order.id, reference, expiresAt: Date.now() + TTL * 1000 };
    if (!validOrder(order, r, cfg.seller) || order.status !== "created") {
      return html(502, "Orden no válida", "Los datos de la orden no coinciden con la simulación esperada.");
    }
    let redirect: URL;
    try { redirect = new URL(order.checkout_url); } catch { return html(502, "URL inválida", "No se recibió un enlace de pago válido."); }
    if (redirect.protocol !== "https:" || redirect.hostname !== "www.mercadopago.com.ar" || redirect.username || redirect.password || redirect.port || !redirect.pathname.startsWith("/checkout/")) {
      return html(502, "URL inválida", "El enlace no coincide con el checkout de Mercado Pago.");
    }
    const result = NextResponse.redirect(redirect, { status: 303, headers: NO_CACHE });
    result.cookies.set(COOKIE, seal(cfg.token, r), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: TTL });
    return result;
  } catch {
    return html(502, "Error temporal", "No se pudo comunicar con Mercado Pago. No se realizó ninguna compra desde esta página.");
  }
}

export async function GET(request: NextRequest) {
  const cfg = config();
  if (!cfg || request.nextUrl.origin !== cfg.origin) return disabled();
  const r = unseal(cfg.token, request.cookies.get(COOKIE)?.value);
  const wantsDownload = request.nextUrl.searchParams.get("download") === "1";
  const newOrder = '<form method="post" action="/api/tienda"><button type="submit">Simular compra · ARS 4.500</button></form>';
  if (!r) {
    if (wantsDownload) return html(403, "Descarga no autorizada", "No hay una orden de prueba válida.");
    return html(200, "Prueba de Checkout Pro", "Esta página está aislada de producción. No cobra dinero real; el valor ARS 4.500 es solo un ejemplo.", newOrder);
  }
  try {
    // Nunca se toma el estado de pago de la URL de retorno ni de datos del navegador.
    const order = await loadOrder(cfg.token, r.id);
    if (!order || !validOrder(order, r, cfg.seller)) return html(403, "Orden no verificada", "No pudimos confirmar la orden con Mercado Pago.", wantsDownload ? "" : newOrder);
    const paid = order.status === "processed" && order.status_detail === "accredited" &&
      currencyAmount(order.total_paid_amount) === currencyAmount(PRICE);
    if (!paid) {
      if (wantsDownload) return html(403, "Descarga no autorizada", "La orden aún no está completamente acreditada.");
      return html(200, "Pago todavía no acreditado", "No se habilita la descarga hasta verificar el pago completo directamente con Mercado Pago.", '<a class="action" href="/api/tienda">Actualizar estado</a>' + newOrder);
    }
    if (wantsDownload) {
      return new NextResponse("Prueba de entrega digital Ø UnderTango Club. Orden de sandbox acreditada. Este archivo NO es el PDF comercial.\n", {
        status: 200, headers: { ...NO_CACHE, "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": 'attachment; filename="prueba-entrega-undertango.txt"' },
      });
    }
    return html(200, "Pago de prueba acreditado", "El servidor verificó una orden de sandbox con importe, moneda, referencia y vendedor coincidentes. Ya podés descargar el archivo de prueba.", '<a class="action" href="/api/tienda?download=1">Descargar archivo de prueba</a>');
  } catch {
    return html(502, "Verificación temporalmente no disponible", "No entregamos ningún archivo sin verificar el pago. Volvé a intentar.");
  }
}
