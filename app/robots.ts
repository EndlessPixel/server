import type { MetadataRoute } from "next";

const SITE_URL = "https://www.endlesspixel.cn";

/** 允许抓取与索引的页面范围（排除后台接口、登录/个人页、跳转页与监控数据接口） */
const DISALLOW = ["/api/", "/login", "/profile", "/ai_link", "/systemstatus/"];

/** 主流搜索引擎与 AI 搜索/回答引擎爬虫：明确放行，便于被检索与引用 */
const AI_SEARCH_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Bingbot",
  "DuckAssistBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: AI_SEARCH_BOTS, allow: "/", disallow: DISALLOW },
      { userAgent: "*", allow: "/", disallow: DISALLOW },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
