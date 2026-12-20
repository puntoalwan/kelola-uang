import type { MetadataRoute } from "next";

const SITE_URL = "https://kelola-uang-eta.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "monthly", priority: 1.0 },
    { url: `${SITE_URL}/aplikasi`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/privasi`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/syarat`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
