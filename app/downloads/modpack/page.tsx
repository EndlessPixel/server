import Link from "next/link";
import { BRAND_ASSETS } from "@/lib/brand";
import type { Metadata } from "next";
import { DownloadSection } from "@/components/download-section_modpack";
import { BackButton, HelpSection } from "@/components/help-section";
import { PageHeader, ContentContainer } from "@/components/page-primitives";
import { ExternalLink } from "lucide-react";

export const metadata: Metadata = {
  title: "客户端整合包下载",
  description:
    "下载 EndlessPixel Minecraft 服务器最新客户端整合包。当前最新版为 26.2。兼容 26.1.2、26.1.1、26.1、1.21.11、1.21.10、1.21.9、1.21.8、1.21.4 等历史稳定版，包含 Fabric 模组包和优化配置。提供主分支和 Real 分支两种版本选择。",
  keywords: [
    "Minecraft下载",
    "模组包下载",
    "Fabric",
    "客户端下载",
    "26.2",
    "EndlessPixel",
    "整合包",
    "26.1.2",
    "26.1.1",
    "26.1",
    "1.21.11",
    "1.21.9",
    "1.21.8",
    "1.21.6",
    "1.21.4",
  ],
  alternates: { canonical: "https://www.endlesspixel.cn/downloads/modpack" },
  openGraph: {
    title: "客户端整合包下载 | EndlessPixel Minecraft 服务器",
    description:
      "下载 EndlessPixel Minecraft 服务器最新客户端整合包，体验优化的游戏内容和丰富的模组功能。",
    url: "https://www.endlesspixel.cn/downloads/modpack",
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

export default function DownloadsPage() {
  return (
    <ContentContainer className="py-12 md:py-20">
      <PageHeader
        title="EndlessPixel 整合包"
        actions={
          <div className="flex flex-wrap items-center gap-4">
            <BackButton href="/downloads" label="返回下载页面" />
            <a
              href="https://github.com/EndlessPixel/EndlessPixel-Modpack/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              GitHub 发布页 <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        }
      />
      <DownloadSection />
      <HelpSection githubIssueUrl="https://github.com/EndlessPixel/EndlessPixel-Modpack/issues">
        <Link href="/downloads/modpack/issues">Issue 列表</Link>
      </HelpSection>
    </ContentContainer>
  );
}
