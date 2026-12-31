import type { MetadataRoute } from "next";
import { launcherRepos } from "@/lib/launcherMeta";

const SITE_URL = "https://www.endlesspixel.cn";

/**
 * 只收录本站可被索引的页面：全部使用无尾斜杠 URL（与 Next.js 默认路由一致），
 * 不包含 noindex 页面（/profile、/login、/ai_link、Issue 页）和外部域名页面。
 */
const STATIC_ENTRIES: MetadataRoute.Sitemap = [
  {
    url: `${SITE_URL}/`,
    changeFrequency: "daily",
    priority: 1.0,
  },
  {
    url: `${SITE_URL}/downloads`,
    changeFrequency: "weekly",
    priority: 0.9,
  },
  {
    url: `${SITE_URL}/downloads/launcher`,
    changeFrequency: "weekly",
    priority: 0.8,
  },
  {
    url: `${SITE_URL}/downloads/modpack`,
    changeFrequency: "weekly",
    priority: 0.8,
  },
  {
    url: `${SITE_URL}/downloads/modpack_app`,
    changeFrequency: "weekly",
    priority: 0.8,
  },
  {
    url: `${SITE_URL}/downloads/resource-packs`,
    changeFrequency: "monthly",
    priority: 0.7,
  },
  {
    url: `${SITE_URL}/downloads/custom_downloads`,
    changeFrequency: "monthly",
    priority: 0.7,
  },
  {
    url: `${SITE_URL}/status`,
    changeFrequency: "hourly",
    priority: 0.7,
  },
  {
    url: `${SITE_URL}/status/mcserverstatus`,
    changeFrequency: "hourly",
    priority: 0.7,
  },
  {
    url: `${SITE_URL}/quiz`,
    changeFrequency: "monthly",
    priority: 0.6,
  },
  {
    url: `${SITE_URL}/about`,
    changeFrequency: "monthly",
    priority: 0.6,
  },
  {
    url: `${SITE_URL}/about/repository`,
    changeFrequency: "weekly",
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/join`,
    changeFrequency: "monthly",
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/gallery`,
    changeFrequency: "weekly",
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/live`,
    changeFrequency: "hourly",
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/changelog`,
    changeFrequency: "weekly",
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/skin`,
    changeFrequency: "monthly",
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/terms`,
    changeFrequency: "yearly",
    priority: 0.3,
  },
  {
    url: `${SITE_URL}/privacy`,
    changeFrequency: "yearly",
    priority: 0.3,
  },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...STATIC_ENTRIES,
    ...launcherRepos.map((launcher) => ({
      url: `${SITE_URL}/downloads/launcher/${launcher.key}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
