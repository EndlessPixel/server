import type { MetadataRoute } from "next";

const SITE_URL = "https://www.endlesspixel.cn";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/login", "/profile", "/ai_link", "/systemstatus/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
