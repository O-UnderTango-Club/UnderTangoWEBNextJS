import type { Metadata } from "next";
import { headers, cookies } from "next/headers";
import Script from "next/script";
import Studio from "./Studio";
import { editions, type Language } from "./studio-copy";

type Props = { searchParams: Promise<{lang?:string}> };

async function language(props:Props): Promise<Language> {
  const explicit = (await props.searchParams).lang;
  if (explicit==="en" || explicit==="pt" || explicit==="es") return explicit;
  const preferred=(await cookies()).get("ut-home-language")?.value;
  if (preferred==="en" || preferred==="pt" || preferred==="es") return preferred;
  const first=(await headers()).get("accept-language")?.split(",")[0].toLowerCase();
  return first?.startsWith("pt") ? "pt" : !first || first.startsWith("es") ? "es" : "en";
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const lang = await language(props);
  const { title, description }=editions[lang];
  return {
    title, description,
    alternates:{ canonical:"/", languages:{es:"/?lang=es", en:"/?lang=en", pt:"/?lang=pt", "x-default":"/"} },
    openGraph:{ title, description, siteName:"Ø UnderTango Club", type:"website",
      locale: {es:"es_AR",en:"en_US",pt:"pt_BR"}[lang], url:"/?lang="+lang,
      images:[{url:"/assets/images/grupal1.png",width:978,height:687,alt:"UnderTango Club"}] },
    twitter:{card:"summary_large_image",title,description,images:["/assets/images/grupal1.png"]}
  };
}

export default async function HomePage(props:Props) {
  const lang = await language(props);
  return <>
      <Script strategy="afterInteractive" async src="https://www.googletagmanager.com/gtag/js?id=G-MDX0M5KKDM" />
      <Script id="google-analytics">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag("js", new Date());
          gtag("config", "G-MDX0M5KKDM");
        `}
      </Script>

      <Script id="meta-pixel">
        {`
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '1353890722495845');
          fbq('track', 'PageView');
        `}
      </Script>

      <Studio lang={lang}/>
  </>;
}
