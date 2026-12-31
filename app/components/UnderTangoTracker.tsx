"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isAcademiaHost, isAcademiaPath } from "../../src/lib/academia-routing";

type Attribution = {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
};

const VISITOR_KEY = "undertango_visitor_id";
const SESSION_KEY = "undertango_session_id";
const ATTRIBUTION_KEY = "undertango_attribution";

function id(prefix: string) {
  const value = typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}_${value}`;
}

function persistentId(storage: Storage, key: string, prefix: string) {
  const existing = storage.getItem(key);
  if (existing) return existing;
  const created = id(prefix);
  storage.setItem(key, created);
  return created;
}

function getAttribution(privacyLanding = false): Attribution {
  const params = new URLSearchParams(window.location.search);
  const fromUrl: Attribution = {
    utmSource: params.get("utm_source") || "",
    utmMedium: params.get("utm_medium") || "",
    utmCampaign: params.get("utm_campaign") || "",
    utmContent: params.get("utm_content") || "",
  };

  const safe = (value: Attribution): Attribution => privacyLanding ? Object.fromEntries(Object.entries(value).map(([k,v]) => [k, typeof v === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(v) ? v : ""])) as Attribution : value;
  if (Object.values(fromUrl).some(Boolean)) {
    sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(safe(fromUrl)));
    return safe(fromUrl);
  }

  try {
    const stored = sessionStorage.getItem(ATTRIBUTION_KEY);
    return stored ? safe({ ...fromUrl, ...JSON.parse(stored) }) : fromUrl;
  } catch {
    return fromUrl;
  }
}

function inferIntent(pathname: string) {
  const path = pathname.toLowerCase();
  if (path.includes("clases")) return "aprender_tango";
  if (path.includes("reservas")) return "contratar_show";
  if (path.includes("userscalendar") || path.includes("agenda")) return "ver_tango";
  return "";
}

function shouldTrack() {
  const hostname = window.location.hostname.toLowerCase();
  const pathname = window.location.pathname.toLowerCase();

  if (isAcademiaHost(hostname) || isAcademiaPath(pathname)) return false;

  if (hostname.startsWith("aprende.")) return false;
  if (pathname.startsWith("/aprende")) return false;
  if (pathname.startsWith("/proyectos")) return false;
  if (pathname === "/847" || pathname === "/chloe" || pathname.startsWith("/panel-de-control") || pathname.startsWith("/central-de-control")) return false;
  if (pathname.startsWith("/finanzas")) return false;
  return true;
}

function send(payload: Record<string, string>) {
  const json = JSON.stringify(payload);

  if (navigator.sendBeacon) {
    const blob = new Blob([json], { type: "application/json" });
    if(navigator.sendBeacon("/api/undertango/event", blob)) return;
  }

  void fetch("/api/undertango/event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: json,
    keepalive: true,
  });
}

export default function UnderTangoTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!shouldTrack()) return;
    const pagePath = window.location.pathname;
    const support=pagePath==="/contribuir";
    const measured = support || pagePath === "/musica/aprender-piano" || pagePath === "/musica/componer-sin-instrumentos" || pagePath === "/tienda";
    const privacyLanding = ["/", "/prensa", "/clasesgrupales", "/clasesprivadas", "/club"].includes(pagePath.toLowerCase());
    const minimalCapture = measured || privacyLanding;
    // Respect browser-level privacy signals for optional analytics on these pages.
    if (minimalCapture && (navigator.doNotTrack === "1" ||
      (navigator as Navigator & {globalPrivacyControl?: boolean}).globalPrivacyControl === true)) return;
    const pageVisit = id("visit");
    const currentParams = new URLSearchParams(window.location.search);
    const limitedParams = new URLSearchParams();
    for (const key of ["utm_source","utm_medium","utm_campaign","utm_content"]) {
      const value = currentParams.get(key); if(value && (!privacyLanding || /^[a-zA-Z0-9_-]{1,80}$/.test(value))) limitedParams.set(key,value.slice(0,200));
    }
    if(privacyLanding){ const lang=currentParams.get("lang"); if(lang && /^(es|en|pt)$/.test(lang)) limitedParams.set("lang",lang); }
    if(support){
      const from=currentParams.get("desde")||"";
      limitedParams.set("desde",/^(inicio|pie|pablo|777|7777|7777-clic|860|860-clic|pie-mensual|pablo-mensual|777-mensual|prueba)$/.test(from)?from:"directo");
    }
    const capturedPath = minimalCapture ? pagePath + (limitedParams.toString() ? "?" + limitedParams.toString() : "") : pagePath + window.location.search;
    let capturedReferrer = document.referrer;
    if (minimalCapture && capturedReferrer) {try{capturedReferrer = new URL(capturedReferrer).origin;}catch{capturedReferrer="";}}
    const destination = support ? "aportes" : pagePath === "/musica/aprender-piano" ? "musica_piano_v1" : pagePath === "/musica/componer-sin-instrumentos" ? "musica_composicion_v1" : "tienda_pulso_v1";
    let visibleMs = 0, activeSince: number | null = document.visibilityState === "visible" ? performance.now() : null;
    let maxScroll = 0, lastAction = "page_view", lastCheckpoint = 0;
    const elapsed = () => Math.round(Math.min(86400000, visibleMs + (activeSince === null ? 0 : Math.max(0, performance.now() - activeSince))));
    const updateScroll = () => {
      const height = document.documentElement.scrollHeight;
      if (height > 0) maxScroll = Math.max(maxScroll, Math.min(100, Math.round((window.scrollY + window.innerHeight) / height * 100)));
    };
    updateScroll();

    const visitorId = persistentId(localStorage, VISITOR_KEY, "uv");
    const sessionId = persistentId(sessionStorage, SESSION_KEY, "us");
    const attribution = getAttribution(privacyLanding);
    if (window.location.hostname.endsWith(".vercel.app")) attribution.utmSource = "ut_preview";

    const base = () => ({
      visitorId,
      sessionId,
      path: capturedPath,
      referrer: capturedReferrer || "",
      ...attribution,
      ...(measured ? { notes: JSON.stringify({v:2,visit_id:pageVisit,visible_ms:elapsed(),max_scroll:maxScroll,last_action:lastAction}) } : {}),
    });

    send({
      eventId: id("ue"),
      event: "page_view",
      destination: support ? "aportes" : "page",
      intent: inferIntent(window.location.pathname),
      subintent: support ? limitedParams.get("desde")||"directo" : "",
      cta: "",
      ...base(),
    });

    const recordActivity = (key: string, action = true) => {
      if (!measured) return;
      if (action) lastAction = key;
      updateScroll();
      send({eventId:id("ue"),event:"shop_activity",destination,
        intent:pagePath==="/tienda"?"aprender_tango":"",subintent:key,cta:key,...base()});
    };
    const handleClick = (event: MouseEvent) => {
      const origin = event.target as Element | null;
      const btn = origin?.closest<HTMLButtonElement>("button");
      if (measured && btn && pagePath === "/musica/aprender-piano" && btn.closest("#lectura")) {
        const label = btn.textContent?.trim();
        if (label === "Ver pista") recordActivity("lectura_hint");
        else if (label === "Practicar otra vez") recordActivity("lectura_reset");
      }
      const anchor = origin?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;

      const href = anchor.href || "";
      const explicitEvent = anchor.dataset.undertangoEvent || "";
      const isWhatsapp = href.includes("wa.me/") || href.includes("whatsapp.com/");

      if (!explicitEvent && !isWhatsapp) return;
      if (measured) lastAction = anchor.dataset.undertangoSubintent || explicitEvent || "whatsapp_click";

      send({
        eventId: id("ue"),
        event: explicitEvent || "whatsapp_click",
        destination: anchor.dataset.undertangoDestination || (privacyLanding && isWhatsapp ? "whatsapp_contact" : href),
        intent: anchor.dataset.undertangoIntent || inferIntent(window.location.pathname),
        subintent: anchor.dataset.undertangoSubintent || "",
        cta: anchor.dataset.undertangoCta || anchor.textContent?.trim().slice(0, 120) || "",
        ...base(),
      });
    };

    const handleShop = (event: Event) => {
      const key = (event as CustomEvent).detail;
      const music = window.location.pathname === "/musica/aprender-piano" || window.location.pathname === "/musica/componer-sin-instrumentos";
      if ((!music && window.location.pathname !== "/tienda") || typeof key !== "string" ||
        !/^(pulso_(view|start|repeat|finish|timeout)|guia_offer|survey_open|reason_(solo|ritmo|pago|precio|video|idioma|despues)|piano_(start|finish|step_[1-6]|error|reset)|lectura_(start|finish|step_[1-9]|error)|compose_(start|step_[1-3]|finish|play|back|reset|download)|eco_(start|turn|level_[1-4]|mic_on|mic_unavailable|practice_start|practice_finish))$/.test(key)) return;
      recordActivity(key);
    };
    let sectionObserver: IntersectionObserver | undefined;
    if (measured && "IntersectionObserver" in window) {
      const reading = document.getElementById("lectura");
      const piano = document.querySelector('[aria-label="Teclado musical de una octava"]')?.closest("section");
      const pulse = document.querySelector('[data-shop-view="pulso_view"]');
      const composer = document.getElementById("componer");
      const eco = document.getElementById("eco-piano");
      const guide = document.querySelector('[data-shop-view="guia_offer"]');
      const targets: [Element|null|undefined,string][] = [[reading,"lectura_view"],[piano,"piano_view"],[pulse,"pulso_section_view"],[composer,"compose_view"],[eco,"eco_view"],[guide,"guia_offer"]];
      const known = new Map<Element,string>();
      sectionObserver = new IntersectionObserver(entries => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio >= .2) {
            const key = known.get(e.target);
            if (key) recordActivity(key,false);
            sectionObserver?.unobserve(e.target);
          }
        }
      }, {threshold:.2});
      for (const [element,key] of targets) if(element) {known.set(element,key);sectionObserver.observe(element);}
    }
    const pause = () => {
      if(activeSince !== null){visibleMs += Math.max(0,performance.now()-activeSince);activeSince=null;}
    };
    const resume = () => {
      if(activeSince === null && document.visibilityState==="visible") activeSince=performance.now();
    };
    const onVisibility = () => {
      if(document.visibilityState==="hidden"){pause();recordActivity("visit_hidden",false);}
      else {resume();recordActivity("visit_resume",false);}
    };
    const onPageHide = () => {pause();recordActivity("visit_pagehide",false);};
    const onPageShow = () => {resume();};
    let timer: number | undefined;
    if(measured){
      document.addEventListener("visibilitychange",onVisibility);
      window.addEventListener("pagehide",onPageHide);
      window.addEventListener("pageshow",onPageShow);
      window.addEventListener("scroll",updateScroll,{passive:true});
      timer=window.setInterval(()=>{
        const now=elapsed();
        if(activeSince!==null && now-lastCheckpoint>=14000){lastCheckpoint=now;recordActivity("visit_checkpoint",false);}
      },15000);
    }
    document.addEventListener("ut:shop",handleShop);
    document.addEventListener("click", handleClick, true);
    return () => {
      if (measured){
        pause();recordActivity("visit_route_exit",false);
        if(timer!==undefined)window.clearInterval(timer);
        document.removeEventListener("visibilitychange",onVisibility);
        window.removeEventListener("pagehide",onPageHide);
        window.removeEventListener("pageshow",onPageShow);
        window.removeEventListener("scroll",updateScroll);
        sectionObserver?.disconnect();
      }
      document.removeEventListener("ut:shop", handleShop);
      document.removeEventListener("click", handleClick, true);
    };
  }, [pathname]);

  return null;
}
