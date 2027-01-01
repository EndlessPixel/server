import Link from "next/link";
import { BRAND_ASSETS } from "@/lib/brand";
import { Suspense } from "react";
import type { Metadata } from "next";
import { DownloadSection } from "@/components/download-section-launcher";
import { BackButton, HelpSection } from "@/components/help-section";
import { PageHeader, ContentContainer } from "@/components/page-primitives";
import { ReleasesSkeleton } from "@/components/ui/skeleton-templates";

export const metadata: Metadata = {
  title: "整合包下载工具",
  description:
    "下载 EndlessPixel Minecraft Modpack Downloader Tools。支持下载最新版 EndlessPixel 客户端整合包。",
  keywords: ["Minecraft", "模组包下载", "EndlessPixel", "整合包"],
  alternates: { canonical: "https://www.endlesspixel.cn/downloads/modpack_app" },
  openGraph: {
    title: "整合包下载工具 | EndlessPixel Minecraft 服务器",
    description:
      "下载 EndlessPixel Minecraft Modpack Downloader Tools。支持下载最新版 EndlessPixel 客户端整合包。",
    url: "https://www.endlesspixel.cn/downloads/modpack_app",
    images: [
      {
        url: "/banner.jpg",
        width: 1200,
        height: 630,
        alt: "EndlessPixel 资源下载 - EndlessPixel Modpack APP",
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
        title="EndlessPixel Modpack Downloader Tools"
        description="下载最新版 EndlessPixel 客户端整合包。"
        actions={<BackButton href="/downloads" label="返回下载页面" />}
      />
      <Suspense fallback={<ReleasesSkeleton />}>
        <DownloadSection
          title="EndlessPixel Modpack APP"
          githubApiUrl="https://api.github.com/repos/EndlessPixel/EndlessPixel-ModpackAPP/releases"
        />
      </Suspense>
      <HelpSection githubIssueUrl="https://github.com/EndlessPixel/EndlessPixel-ModpackAPP/issues">
        <Link href="/downloads/modpack_app/issues">Issue 列表</Link>
      </HelpSection>
    </ContentContainer>
  );
}
