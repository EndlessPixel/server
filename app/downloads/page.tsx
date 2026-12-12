import Link from "next/link";
import type { Metadata } from "next";
import { Bot, ExternalLink, Grid, Link2, Package, Palette, Smartphone } from "lucide-react";
import { PageHeader, ContentContainer } from "@/components/page-primitives";
import { BRAND_ASSETS } from "@/lib/brand";
import { HelpSection } from "@/components/help-section";

export const metadata: Metadata = {
  title: "资源下载 - EndlessPixel Minecraft 服务器",
  description:
    "下载 EndlessPixel Minecraft 服务器客户端整合包、MC 插件、成就语言包与自定义物品材质包。支持 26.2 最新版及 1.21.x 稳定版，提供主分支和 Real 分支。",
  keywords: [
    "Minecraft下载",
    "模组包下载",
    "资源包下载",
    "成就语言包",
    "物品材质包",
    "Fabric",
    "FakePlayer-CE",
    "MC插件",
    "客户端下载",
    "26.2",
    "1.21.11",
    "EndlessPixel",
    "整合包",
  ],
  openGraph: {
    title: "资源下载 | EndlessPixel Minecraft 服务器",
    description: "下载 EndlessPixel 的客户端、模组包和下载工具，挑你需要的就行。",
    url: "https://www.endlesspixel.cn/downloads",
    images: [
      {
        url: "/og-downloads.jpg",
        width: 1200,
        height: 630,
        alt: "EndlessPixel 资源下载",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: BRAND_ASSETS.faviconIco,
  },
};

export default function DownloadsPage() {
  const downloadItems = [
    {
      title: "Minecraft Launcher",
      description: "GitHub第三方启动器合集，适配多版本MC",
      href: "/downloads/launcher",
      icon: <Grid className="h-6 w-6" />,
      color: "from-primary to-accent",
    },
    {
      title: "EndlessPixel Modpack",
      description: "由服主开发的模组包，包含大量优化和功能模组",
      href: "/downloads/modpack",
      icon: <Package className="h-6 w-6" />,
      color: "from-primary to-accent",
    },
    {
      title: "EndlessPixel Modpack APP",
      description: "模组包下载工具",
      href: "/downloads/modpack_app",
      icon: <Smartphone className="h-6 w-6" />,
      color: "from-primary to-accent",
    },
    {
      title: "资源包",
      description: "成就语言包与自定义物品贴图，按需安装",
      href: "/downloads/resource-packs",
      icon: <Palette className="h-6 w-6" />,
      color: "from-primary to-accent",
    },
    {
      title: "自定义下载",
      description: "输入任意 GitHub Releases 地址，一键生成下载页",
      href: "/downloads/custom_downloads",
      icon: <Link2 className="h-6 w-6" />,
      color: "from-primary to-accent",
    },
    {
      title: "FakePlayer-CE",
      description: "我们的 Minecraft 插件，提供假人玩家功能",
      icon: <Bot className="h-6 w-6" />,
      color: "from-primary to-accent",
      links: [
        { label: "插件官网", href: "https://fpce.endlesspixel.cn" },
        {
          label: "GitHub 源码",
          href: "https://github.com/EndlesssPixel-Studio/FakePlayer-CE",
        },
      ],
    },
  ];
  return (
    <ContentContainer className="py-8">
      <PageHeader
        title="资源下载"
        description="客户端、模组包、下载工具都在这里，挑你需要的下载。"
      />
      <div className="mb-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {downloadItems.map((item, index) => {
          const cardClass =
            "group hover-lift block rounded-2xl border-foreground/12 bg-card p-6 backdrop-blur-sm transition-all duration-300 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 dark:border-foreground/16";
          const cardBody = (
            <>
              <div
                className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-linear-to-r ${item.color} mb-4 text-white transition-transform group-hover:scale-110`}
              >
                {item.icon}
              </div>
              <h3 className="mb-2 text-xl font-semibold text-foreground">{item.title}</h3>
              <p className="leading-relaxed text-muted-foreground">{item.description}</p>
            </>
          );

          if ("links" in item && item.links) {
            return (
              <div key={index} className={cardClass} aria-label={`下载 ${item.title}`}>
                {cardBody}
                <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium text-foreground/60">
                  {item.links.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                    >
                      {link.label}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ))}
                </div>
              </div>
            );
          }

          return (
            <Link
              key={index}
              href={item.href ?? "#"}
              className={cardClass}
              aria-label={`下载 ${item.title}`}
            >
              {cardBody}
              <div className="mt-4 flex items-center text-sm font-medium text-foreground/60">
                <span>立即下载</span>
                <svg
                  className="ml-1 h-4 w-4 transform transition-transform group-hover:translate-x-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Additional Info */}
      <HelpSection />
    </ContentContainer>
  );
}
