import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ChangelogList } from "@/components/changelog-list";
import { CHANGELOG_SOURCE, fetchChangelog } from "@/lib/changelog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "更新日志 - EndlessPixel Minecraft 服务器",
  description:
    "查看 EndlessPixel 服务器历史更新记录：核心升级、插件与模组变更、配置优化和问题修复。数据同步自 PCL2 更新日志。",
  keywords: ["EndlessPixel", "更新日志", "服务器更新", "插件更新", "核心升级"],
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
      <main className="py-8">
        <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
          <section className="text-center">
            <h1 className="mb-6 text-4xl font-bold tracking-tight text-foreground md:text-5xl">
              更新日志
            </h1>
            <p className="mx-auto max-w-2xl text-lg leading-relaxed text-muted-foreground">
              服务器核心、插件、模组的历次变更都在这里。数据同步自 PCL2
              更新日志，不用打开启动器也能翻记录。
            </p>
          </section>

          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-muted-foreground">
            <Link
              href="/"
              className="inline-flex items-center gap-2 transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              返回首页
            </Link>
            <a
              href={CHANGELOG_SOURCE}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 transition-colors hover:text-foreground"
            >
              查看 PCL2 源文件 <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          {entries.length > 0 ? (
            <ChangelogList entries={entries} />
          ) : (
            <Card className="border border-foreground/10">
              <CardContent className="p-6 text-sm leading-relaxed text-muted-foreground">
                暂时无法读取更新日志，请稍后再试。也可以直接{" "}
                <a
                  href={CHANGELOG_SOURCE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-foreground underline-offset-4 hover:underline"
                >
                  查看源文件 <ExternalLink className="h-3.5 w-3.5" />
                </a>
                。
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
