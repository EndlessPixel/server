import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { ChangelogList } from "@/components/changelog-list";
import { CHANGELOG_SOURCE, fetchChangelog } from "@/lib/changelog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "更新日志",
  description:
    "查看 EndlessPixel 服务器历史更新记录：核心升级、插件与模组变更、配置优化和问题修复。数据同步自 PCL2 更新日志。",
  keywords: ["EndlessPixel", "更新日志", "服务器更新", "插件更新", "核心升级"],
  alternates: { canonical: "https://www.endlesspixel.cn/changelog" },
  openGraph: {
    title: "更新日志 | EndlessPixel Minecraft 服务器",
    description: "服务器历史更新记录，无需 PCL2 也能在官网查看。",
    url: "https://www.endlesspixel.cn/changelog",
    images: [{ url: "/banner.jpg", width: 1200, height: 630, alt: "EndlessPixel 更新日志" }],
  },
  robots: { index: true, follow: true },
};

export default async function ChangelogPage() {
  const entries = await fetchChangelog().catch(() => []);

  return (
    <div className="min-h-screen bg-background">
      <main className="py-12 md:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <header className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-foreground/10 pb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                更新日志
              </h1>
              <p className="mt-3 text-sm text-muted-foreground">
                服务器核心、插件与模组的历次变更。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-xs text-muted-foreground">
              <Link href="/" className="inline-flex items-center gap-1 hover:text-foreground">
                <ArrowLeft className="h-3.5 w-3.5" />
                返回首页
              </Link>
              <a
                href={CHANGELOG_SOURCE}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-foreground"
              >
                PCL2 源文件 <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </header>

          {entries.length > 0 ? (
            <ChangelogList entries={entries} />
          ) : (
            <p className="py-10 text-sm text-muted-foreground">
              暂时无法读取更新日志，请稍后再试。也可以直接{" "}
              <a
                href={CHANGELOG_SOURCE}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-foreground hover:underline"
              >
                查看源文件 <ArrowRight className="h-3.5 w-3.5" />
              </a>
              。
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
