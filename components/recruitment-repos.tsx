"use client";

import { useEffect, useState } from "react";
import { ExternalLink, GitFork, Star } from "lucide-react";
import { GithubIcon } from "@/components/icons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCount } from "@/lib/format";
import { RECRUITMENT_REPOS } from "@/lib/recruitment";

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
    <section className="space-y-5">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-foreground md:text-3xl">相关项目仓库</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          这些数据来自 GitHub API，方便你先看项目再决定方向。
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {RECRUITMENT_REPOS.map((repo, index) => {
          const stat = stats[repo.id];
          return (
            <Card
              key={repo.id}
              style={{ animationDelay: `${index * 70}ms` }}
              className="animate-in border border-foreground/10 transition-all duration-500 fade-in-0 fill-mode-both slide-in-from-bottom-3 hover:-translate-y-0.5 hover:shadow-md"
            >
              <CardHeader className="gap-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary">
                    <GithubIcon className="h-5 w-5 text-foreground/70" />
                  </span>
                  <a
                    href={`https://github.com/${repo.fullName}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    打开仓库 <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                <div className="space-y-1">
                  <CardTitle className="text-lg">{repo.label}</CardTitle>
                  <p className="font-mono text-[11px] text-muted-foreground">{repo.fullName}</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-muted-foreground">{repo.description}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5" />
                    {loading ? "…" : stat?.stars !== undefined ? formatCount(stat.stars) : "—"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitFork className="h-3.5 w-3.5" />
                    {loading ? "…" : stat?.forks !== undefined ? formatCount(stat.forks) : "—"}
                  </span>
                  {stat?.language && (
                    <span className="rounded-full bg-secondary px-2 py-0.5">{stat.language}</span>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
