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

const shortBase = "https://www.undertangoclub.com/2027#p=";
const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
const decode = value => Uint8Array.from(atob(value.replaceAll("-","+").replaceAll("_","/")), c=>c.charCodeAt(0));
const hex = bytes => Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
async function digest(secret) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",secret)));
}
async function request(body) {
  const response=await fetch("/2027/short-link",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
  if(!response.ok) throw Error("Short link unavailable");
  return response.json();
}
// Encrypt in this browser. The server receives neither the fragment key nor the plan.
export async function shortLink(plan) {
  const secret=crypto.getRandomValues(new Uint8Array(16));
  const nonce=crypto.getRandomValues(new Uint8Array(12));
  const key=await crypto.subtle.importKey("raw",secret,"AES-GCM",false,["encrypt"]);
  const bytes=new TextEncoder().encode(new URL(planLink(plan)).hash);
  const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce},key,bytes));
  const payload=new Uint8Array(nonce.length+encrypted.length);
  payload.set(nonce);payload.set(encrypted,nonce.length);
  const result=await request({op:"create",id:await digest(secret),ciphertext:encode(payload)});
  if(result.ok!==true)throw Error();
  return shortBase+encode(secret);
}
export async function readShortLink(hash) {
  if(!/^#p=[A-Za-z0-9_-]{22}$/.test(hash))throw Error();
  const secret=decode(hash.slice(3));
  if(secret.length!==16 || encode(secret)!==hash.slice(3))throw Error();
  const {ciphertext}=await request({op:"read",id:await digest(secret)});
  if(typeof ciphertext!=="string"||ciphertext.length>16384||!/^[A-Za-z0-9_-]+$/.test(ciphertext))throw Error();
  const payload=decode(ciphertext);
  const key=await crypto.subtle.importKey("raw",secret,"AES-GCM",false,["decrypt"]);
  const clear=await crypto.subtle.decrypt({name:"AES-GCM",iv:payload.slice(0,12)},key,payload.slice(12));
  return readLink(new TextDecoder("utf-8",{fatal:true}).decode(clear));
}
