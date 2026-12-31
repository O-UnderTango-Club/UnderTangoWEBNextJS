import { NextResponse } from "next/server";
import { deviceActor, sameOrigin } from "@/src/lib/panel-access";
import { campaign, directory } from "../../../847/server";
import { validate } from "../../../847/model";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const reply = (data: unknown, status: number) =>
    NextResponse.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  if (
    !deviceActor(req) ||
    !sameOrigin(req) ||
    new URL(req.url).origin !== "https://www.undertangoclub.com"
  )
    return reply({}, 403);
  if (Number(req.headers.get("content-length")) > 350000) return reply({}, 413);
  const raw = await req.text();
  if (raw.length > 350000) return reply({}, 413);
  let data;
  try {
    data = JSON.parse(raw);
    if (!validate(data, directory)) return reply({}, 400);
  } catch {
    return reply({}, 400);
  }
  try {
    const saved = await campaign(data);
    return saved ? reply(saved, 200) : reply({}, 409);
  } catch {
    return reply({}, 503);
  }
}
