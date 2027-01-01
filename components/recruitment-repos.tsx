"use client";

import { useEffect, useState } from "react";
import { ExternalLink, GitFork, Star } from "lucide-react";
import { GithubIcon } from "@/components/icons";
import { formatCount } from "@/lib/format";
import { RECRUITMENT_REPOS } from "@/lib/recruitment";
import { Skeleton } from "@/components/ui/skeleton";

type RepoStat = { stars?: number; forks?: number; language?: string | null };

export function RecruitmentRepos() {
  const [stats, setStats] = useState<Record<string, RepoStat>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const fetchRepo = async (url: string) => {
      // 浏览器直连优先：本地 Node 代理在 TLS 中间人环境下可能请求 GitHub 失败。
      try {
        const direct = await fetch(url, {
          headers: { Accept: "application/vnd.github+json" },
        });
        if (direct.ok) return await direct.json();
      } catch {
        // 继续走站内代理
      }
      const proxied = await fetch(`/api/gh_api?url=${encodeURIComponent(url)}`);
      if (!proxied.ok) throw new Error(String(proxied.status));
      return proxied.json();
    };

    Promise.all(
      RECRUITMENT_REPOS.map(async (repo) => {
        try {
          const url = `https://api.github.com/repos/${repo.fullName}`;
          const data = await fetchRepo(url);
          return [
            repo.id,
            {
              stars: data.stargazers_count,
              forks: data.forks_count,
              language: data.language,
            },
          ] as const;
        } catch {
          return [repo.id, {}] as const;
        }
      }),
    ).then((entries) => {
      if (!alive) return;
      setStats(Object.fromEntries(entries));
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
      {RECRUITMENT_REPOS.map((repo) => {
        const stat = stats[repo.id];
        return (
          <li key={repo.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
            <GithubIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-sm font-semibold text-foreground">{repo.label}</span>
                <span className="font-mono text-[11px] text-muted-foreground">{repo.fullName}</span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">{repo.description}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5" />
                {loading ? (
                  <Skeleton className="h-3 w-6 rounded-full" />
                ) : stat?.stars !== undefined ? (
                  formatCount(stat.stars)
                ) : (
                  "—"
                )}
              </span>
              <span className="inline-flex items-center gap-1">
                <GitFork className="h-3.5 w-3.5" />
                {loading ? (
                  <Skeleton className="h-3 w-6 rounded-full" />
                ) : stat?.forks !== undefined ? (
                  formatCount(stat.forks)
                ) : (
                  "—"
                )}
              </span>
              {stat?.language && (
                <span className="rounded-full bg-secondary px-2 py-0.5">{stat.language}</span>
              )}
              <a
                href={`https://github.com/${repo.fullName}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`打开仓库 ${repo.fullName}`}
                className="text-muted-foreground hover:text-foreground"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
