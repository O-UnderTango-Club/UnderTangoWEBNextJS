export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const target = new URL(request.url);
  target.pathname = "/2027";
  return new Response(null, {
    status: 308,
    headers: { Location: target.pathname + target.search },
  });
}
