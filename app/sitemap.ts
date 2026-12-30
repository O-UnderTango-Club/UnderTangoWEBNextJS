import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://www.undertangoclub.com";

  return [
    {
      url: `${baseUrl}/pablo-cieslik`,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/pablo-cieslik/en`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    { url: `${baseUrl}/pablo-cieslik/recorrido`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/pablo-cieslik/en/journey`, changeFrequency: "monthly", priority: 0.75 },
    {
      url: baseUrl,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/prensa`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/central`,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/shows`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/recursos-djs-vjs`,
      changeFrequency: "monthly",
      priority: 0.82,
    },
    {
      url: `${baseUrl}/tienda`,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/partituras-para-bandoneon`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/museo-familiar`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/galeria`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/reservas`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/faq`,
      changeFrequency: "monthly",
      priority: 0.65,
    },
    {
      url: `${baseUrl}/proyectos`,
      changeFrequency: "weekly",
      priority: 0.55,
    },
    {
      url: `${baseUrl}/mapa`,
      lastModified: "2026-09-16",
      changeFrequency: "weekly",
      priority: 0.75,
    },
  ];
}

