import type { Metadata } from "next";
import { LauncherDownloadPage } from "@/components/launcher-download-page";
import { launcherRepos } from "@/lib/launcherMeta";
import { notFound, redirect } from "next/navigation";

export function generateStaticParams() {
  return launcherRepos.map((item) => ({
    launcher: item.key,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ launcher: string }>;
}): Promise<Metadata> {
  const { launcher: rawKey } = await params;
  const key = (rawKey || "").trim();
  const meta = launcherRepos.find((item) => item.key === key);
  if (!meta) return {};

  const title = `${meta.displayName} 启动器下载`;
  const description = `在 EndlessPixel 官网查看 ${meta.displayName} 的最新版本、发布说明与下载入口，快速安装并进入服务器。`;
  const url = `https://www.endlesspixel.cn/downloads/launcher/${meta.key}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | EndlessPixel Minecraft 服务器`,
      description,
      url,
      type: "website",
      images: [
        { url: "/banner.jpg", width: 1200, height: 630, alt: `${meta.displayName} 启动器下载` },
      ],
    },
  };
}

export default async function Page({ params }: { params: Promise<{ launcher: string }> }) {
  const resolvedParams = await params;
  const key = (resolvedParams?.launcher || "").trim();

  if (!key) {
    redirect("/downloads/launcher");
  }

  const meta = launcherRepos.find((item) => item.key === key);

  if (!meta) {
    notFound();
  }

  return (
    <LauncherDownloadPage
      repoOwner={meta.owner}
      repoName={meta.repo}
      description={`${meta.displayName} 是一款 Minecraft 启动器。本页同步其 GitHub 仓库的最新发布版本与下载入口，方便快速安装并进入 EndlessPixel 服务器。`}
      issuesHref={`/downloads/launcher/${key}/issues`}
    />
  );
}
