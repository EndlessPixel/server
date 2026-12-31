import { RepoInfoSection } from "@/components/repo-info-section";
import { LicenseSection } from "@/components/license-section";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "仓库信息",
  description:
    "查看 EndlessPixel 官网仓库的开源信息：Stars、Forks、语言构成、最新版本、贡献者与开源许可证（AGPL-3.0）。",
  keywords: ["EndlessPixel", "仓库信息", "开源", "GitHub", "AGPL-3.0", "源代码"],
  alternates: { canonical: "https://www.endlesspixel.cn/about/repository" },
  openGraph: {
    title: "仓库信息 | EndlessPixel Minecraft 服务器",
    description: "本站源码完全开源，实时同步 GitHub 仓库数据与开源许可证信息。",
    url: "https://www.endlesspixel.cn/about/repository",
    images: [{ url: "/banner.jpg", width: 1200, height: 630, alt: "EndlessPixel 仓库信息" }],
  },
  robots: { index: true, follow: true },
};

export default function RepositoryPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="py-12 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <header className="mb-12 flex flex-wrap items-end justify-between gap-4 border-b border-foreground/10 pb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                仓库信息
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                本站源码托管在 GitHub，采用 AGPL-3.0 开源。
              </p>
            </div>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              返回关于我们
            </Link>
          </header>

          <RepoInfoSection />
          <LicenseSection />
        </div>
      </main>
    </div>
  );
}
