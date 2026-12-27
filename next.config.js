// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: { PANEL_ACTION_GROUPS: process.env.PANEL_ACTION_GROUPS || "1" },
  async redirects() {
    const homeRedirects = ["www.undertangoclub.com", "undertangoclub.com"].map((host) => ({
      source: "/index.html",
      has: [{ type: "host", value: host }],
      destination: "https://www.undertangoclub.com/",
      permanent: true,
    }));
    const bandRedirects = ["/banda", "/dosis-da-pista"].map((source) => ({
      source,
      destination: "/867-producciones-musicales",
      permanent: true,
    }));
    const cameraEntry = {
      source: "/847/primera-voluntad",
      missing: [{ type: "query", key: "vista", value: "ficha" }],
      destination: "/847/primera-voluntad/experiencia.html?v=toma14",
      permanent: false,
    };
    const offlineScore = {
      source: "/860-multiversos/860-Multiversos.zip",
      destination: "https://github.com/O-UnderTango-Club/860-offline/releases/download/860-offline-b828ebb2269a/860-Multiversos.zip",
      permanent: false,
    };
    // Original bytes preserved in the release; keep existing public download URL.
    const logoDownload = {
      source: "/assets/buzo-logos/assets/logos-para-disenador.zip",
      destination: "https://github.com/O-UnderTango-Club/UnderTangoWEBNextJS/releases/download/downloads-20261226/logos-para-disenador.zip",
      permanent: false,
    };
    return [...homeRedirects, ...bandRedirects, cameraEntry, offlineScore, logoDownload];
  },
};

module.exports = nextConfig;

