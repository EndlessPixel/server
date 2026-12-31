import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ExternalLink } from "lucide-react";
import { PageHeader, ContentContainer } from "@/components/page-primitives";
import { BRAND_ASSETS } from "@/lib/brand";
import { HelpSection } from "@/components/help-section";

export const metadata: Metadata = {
  title: "资源下载",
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
  alternates: { canonical: "https://www.endlesspixel.cn/downloads" },
  openGraph: {
    title: "资源下载 | EndlessPixel Minecraft 服务器",
    description: "下载 EndlessPixel 的客户端、模组包和下载工具，挑你需要的就行。",
    url: "https://www.endlesspixel.cn/downloads",
    images: [
      {
        url: "/banner.jpg",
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

const DOWNLOAD_ITEMS = [
  {
    title: "Minecraft Launcher",
    description: "GitHub 第三方启动器合集，适配多版本 MC",
    href: "/downloads/launcher",
  },
  {
    title: "EndlessPixel Modpack",
    description: "由服主开发的模组包，包含大量优化和功能模组",
    href: "/downloads/modpack",
  },
  {
    title: "EndlessPixel Modpack APP",
    description: "模组包下载工具",
    href: "/downloads/modpack_app",
  },
  {
    title: "资源包",
    description: "成就语言包与自定义物品贴图，按需安装",
    href: "/downloads/resource-packs",
  },
  {
    title: "自定义下载",
    description: "输入任意 GitHub Releases 地址，一键生成下载页",
    href: "/downloads/custom_downloads",
  },
  {
    title: "FakePlayer-CE",
    description: "我们的 Minecraft 插件，提供假人玩家功能",
    links: [
      { label: "插件官网", href: "https://fpce.endlesspixel.cn" },
      {
        label: "GitHub 源码",
        href: "https://github.com/EndlesssPixel-Studio/FakePlayer-CE",
      },
    ],
  },
];

const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";
const SECTION_TITLE = "mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl";

export default function DownloadsPage() {
  return (
    <ContentContainer className="py-12 md:py-20">
      <PageHeader
        title="资源下载"
        description="客户端、模组包、下载工具都在这里，挑你需要的下载。"
      />

      <section className="mb-16">
        <p className={SECTION_LABEL}>01 / Downloads</p>
        <h2 className={SECTION_TITLE}>下载入口</h2>
        <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
          {DOWNLOAD_ITEMS.map((item, index) => {
            const main = (
              <>
                <span className="font-mono text-xs text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                </div>
              </>
            );
            return (
              <li key={item.title}>
                {"links" in item && item.links ? (
                  <div className="grid gap-2 py-4 sm:grid-cols-[2.5rem_1fr_auto] sm:items-center sm:gap-5">
                    {main}
                    <div className="flex flex-wrap gap-4 sm:justify-end">
                      {item.links.map((link) => (
                        <a
                          key={link.href}
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                        >
                          {link.label} <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                ) : (
                  <Link
                    href={item.href ?? "#"}
                    className="group grid gap-2 py-4 sm:grid-cols-[2.5rem_1fr_auto] sm:items-center sm:gap-5"
                  >
                    {main}
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground group-hover:text-foreground">
                      进入 <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <HelpSection />
    </ContentContainer>
  );
}
