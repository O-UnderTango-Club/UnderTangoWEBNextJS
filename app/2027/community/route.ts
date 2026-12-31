import { createHmac } from "node:crypto";
import { sameOrigin } from "../../../src/lib/panel-access";
import {
  configuration,
  readBody,
  reply,
  visitorRate,
} from "../../../src/lib/wall360-server";
import { communityRPC } from "../../../src/lib/community2027";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return reply(await communityRPC("visits", { p_country: null }));
  } catch {
    return reply({}, 503);
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({}, 403);
  const cfg = configuration(request);
  if (cfg?.scope !== "live") return reply({}, 503);
  let data;
  try {
    data = await readBody(request);
  } catch (e) {
    return reply({}, e instanceof RangeError ? 413 : 400);
  }
  const { kind, value, website } = data || {};
  try {
    if (kind === "visit") {
      const country = request.headers.get("x-vercel-ip-country") || "";
      const seen = /(?:^|;\s*)ut2027_seen=1(?:;|$)/.test(
        request.headers.get("cookie") || "",
      );
      const bot = /bot\b|crawler|spider|slurp|headless|lighthouse/i.test(
        request.headers.get("user-agent") || "",
      );
      const stats = await communityRPC("visits", {
        p_country:
          seen || bot ? null : /^[A-Z]{2}$/.test(country) ? country : "ZZ",
      });
      const res = reply(stats);
      if (!bot)
        res.headers.set(
          "Set-Cookie",
          "ut2027_seen=1; Max-Age=1800; Path=/2027/community; Secure; HttpOnly; SameSite=Strict",
        );
      return res;
    }
    if (
      website ||
      typeof value !== "string" ||
      !value.trim() ||
      value.includes("\0")
    )
      return reply({}, 400);
    if (kind === "subscribe") {
      if (
        value.length > 254 ||
        !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value.trim())
      )
        return reply({}, 400);
    } else if (kind !== "idea" || value.length > 500) return reply({}, 400);
    const rate = visitorRate(request, cfg.capability, "wall");
    if (!rate) return reply({}, 503);
    const tag = createHmac("sha256", cfg.capability)
      .update("2027/" + kind + "/" + rate)
      .digest("hex");
    const ok = await communityRPC("form", {
      p_kind: kind,
      p_value: value.trim(),
      p_tag: tag,
    });
    return ok === true ? reply({ ok: true }) : reply({}, 429);
  } catch {
    return reply({}, 503);
  }
}
