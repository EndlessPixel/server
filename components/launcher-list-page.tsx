"use client";

import { useEffect, useState } from "react";
import { launcherRepos } from "@/lib/launcherMeta";
import { ArrowRight, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { BackButton } from "@/components/help-section";
import { PageHeader, ContentContainer } from "@/components/page-primitives";

const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";
const SECTION_TITLE = "mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl";

export function LauncherListPage() {
  const [loading, setLoading] = useState(true);
  const [repoStatus, setRepoStatus] = useState<Record<string, boolean | "empty">>({});

  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        const promises = launcherRepos.map(async (repo) => {
          try {
            const res = await fetch(
              `https://api.github.com/repos/${repo.owner}/${repo.repo}/releases`,
              { signal: AbortSignal.timeout(5000) },
            );
            if (!res.ok) return { key: repo.key, status: false };
            const data = await res.json();
            if (!Array.isArray(data) || data.length === 0) {
              return { key: repo.key, status: "empty" as const };
            }
            const hasAssets = data.some(
              (release: { assets?: unknown[] }) =>
                Array.isArray(release.assets) && release.assets.length > 0,
            );
            return { key: repo.key, status: hasAssets ? true : ("empty" as const) };
          } catch {
            return { key: repo.key, status: false };
          }
        });
        const results = await Promise.all(promises);
        const statusMap: Record<string, boolean | "empty"> = {};
        results.forEach(({ key, status }) => {
          statusMap[key] = status;
        });
        setRepoStatus(statusMap);
      } catch {
      } finally {
        setLoading(false);
      }
    };
    const timer = setTimeout(fetchStatuses, 100);
    return () => clearTimeout(timer);
  }, []);

  const getReleaseStatus = (repo: (typeof launcherRepos)[0]) => {
    if (loading) return undefined;
    return repoStatus[repo.key] ?? repo.releases;
  };

  return (
    <ContentContainer className="py-12 md:py-20">
      <PageHeader
        title="启动器下载"
        description="挑一个顺手的启动器，进服玩。"
        actions={<BackButton href="/downloads" label="返回下载页面" />}
      />

      <section className="mb-12">
        <p className={SECTION_LABEL}>01 / Launchers</p>
        <h2 className={SECTION_TITLE}>可选启动器</h2>
        {loading ? (
          <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
            {Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="flex items-center gap-4 py-4">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-40" />
                <Skeleton className="ml-auto h-4 w-16" />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
            {launcherRepos.map((r, index) => {
              const status = getReleaseStatus(r);
              return (
                <li key={r.key}>
                  <Link
                    href={`/downloads/launcher/${r.key}`}
                    className="group grid gap-2 py-4 sm:grid-cols-[2.5rem_1fr_auto] sm:items-center sm:gap-5"
                  >
                    <span className="font-mono text-xs text-primary">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-foreground">{r.displayName}</h3>
                      <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                        {r.owner}/{r.repo}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      {status === true && (
                        <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" /> 可下载
                        </span>
                      )}
                      {status === "empty" && (
                        <span className="text-muted-foreground">暂无发布文件</span>
                      )}
                      {status === false && (
                        <span className="text-muted-foreground">暂无 Releases</span>
                      )}
                      <span className="inline-flex items-center gap-1 text-muted-foreground group-hover:text-foreground">
                        进入 <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-foreground/10 pt-5 text-xs text-muted-foreground">
        <Link
          href="/downloads/custom_downloads"
          className="inline-flex items-center gap-1 hover:text-foreground"
        >
          自定义下载 <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <a
          href="https://github.com/EndlessPixel/server/blob/main/lib/launcherMeta.ts"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-foreground"
        >
          贡献新的启动器 <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </ContentContainer>
  );
}
