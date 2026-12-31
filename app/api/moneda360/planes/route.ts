import { NextRequest } from "next/server";
import { operationsConfig } from "../../../../src/lib/panel-operations";
import { readBody, reply, rpcBase, publishable } from "../../../../src/lib/wall360-server";
import { emojis } from "../../../../public/2027/emojis.js";

function valid(value:unknown, max:number) {
  return typeof value === "string" && value.length <= max && !value.includes("\0");
}

export async function POST(req:NextRequest) {
  if (req.headers.get("origin") !== "https://www.undertangoclub.com" ||
      req.headers.get("content-type") !== "application/json") return reply({},403);
  const token = req.cookies.get("__Secure-ut360")?.value;
  if (!token) return reply({login:true},401);
  try {
    const {url,key} = operationsConfig();
    const options = {cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)} as const;
    const identity = await fetch(url+"/auth/v1/user", {
      ...options,headers:{apikey:publishable,Authorization:"Bearer "+token}
    });
    if ([401,403].includes(identity.status)) return reply({login:true},401);
    if (!identity.ok) return reply({},503);
    const user = await identity.json();
    if (!user.id || user.app_metadata?.provider !== "google") return reply({},403);
    const body = await readBody(req, 16384);
    const endpoint = new URL("../ut2027_plans",rpcBase);
    const headers = {apikey:key,"Content-Type":"application/json",Prefer:"return=minimal"};
    if (body?.op === "save") {
      const {symbols,meaning,alias,goals} = body.plan || {};
      if (!Array.isArray(symbols) || symbols.length !== 4 || symbols.some(s=>!emojis.includes(s)) ||
          !valid(meaning,160) || !meaning.trim() || !valid(alias,28) || !alias.trim() ||
          !Array.isArray(goals) || goals.length>12 ||
          goals.some(g=>!valid(g?.text,64) || (g.icon!=="" && !emojis.includes(g.icon)))) return reply({},400);
      const plan = {symbols,meaning,alias,goals:goals.map(({text,icon})=>({text,icon}))};
      const res = await fetch(endpoint,{...options,headers,method:"POST",body:JSON.stringify({user_id:user.id,plan})});
      return res.ok ? reply({ok:true},201) : reply({},503);
    }
    endpoint.searchParams.set("user_id","eq."+user.id);
    if (body?.op === "delete" && typeof body.id==="string" && /^[\da-f-]{36}$/.test(body.id)) {
      endpoint.searchParams.set("id","eq."+body.id);
      const res = await fetch(endpoint,{...options,headers,method:"DELETE"});
      return res.ok ? reply({ok:true}) : reply({},503);
    }
    if (body?.op !== "list") return reply({},400);
    endpoint.searchParams.set("select","id,created_at,plan");
    endpoint.searchParams.set("order","created_at.desc");
    const res = await fetch(endpoint,{...options,headers});
    if (!res.ok) return reply({},503);
    return reply({name:user.user_metadata?.full_name || "Under Tango",versions:await res.json()});
  } catch (err) {
    return reply({},err instanceof RangeError ? 413 : 503);
  }
}
