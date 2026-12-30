import { permanentRedirect } from "next/navigation";
export default async function Institutional({searchParams}:{searchParams:Promise<{lang?:string}>}){const lang=(await searchParams).lang;permanentRedirect("/prensa?lang="+(lang==="en"||lang==="pt"?lang:"es"));}
