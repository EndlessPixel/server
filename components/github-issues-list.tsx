"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Loader2,
  AlertCircle,
  CheckCircle,
  MessageSquare,
  ArrowLeft,
  ExternalLink,
  GitPullRequest,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { formatTimeAgo, getContrastColor } from "@/lib/format";

interface GitHubIssue {
  id: number;
  number: number;
  title: string;
  html_url: string;
  user: { login: string; avatar_url: string };
  created_at: string;
  updated_at: string;
  comments: number;
  state: "open" | "closed";
  labels: { name: string; color: string }[];
  pull_request?: object;
}

interface PaginationInfo {
  totalPages: number;
  currentPage: number;
  itemsPerPage: number;
}

const parseLinkHeader = (header: string | null) => {
  if (!header) return {};
  const links: Record<string, string> = {};
  header.split(",").forEach((p) => {
    const m = p.match(/<([^>]+)>;\s*rel="([^"]+)"/);
    if (m) links[m[2]] = m[1];
  });
  return links;
};

const calcTotalPages = (link: string | null) => {
  if (!link) return 1;
  const last = parseLinkHeader(link).last;
  if (!last) return 1;
  const p = new URL(last).searchParams.get("page");
  return p ? parseInt(p, 10) : 1;
};
function StatsBar({
  openCnt,
  closeCnt,
  openPRCnt,
  totalCmt,
}: {
  openCnt: number;
  closeCnt: number;
  openPRCnt: number;
  totalCmt: number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-foreground/10 py-4 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <AlertCircle className="h-3.5 w-3.5" /> 开放问题 {openCnt}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <CheckCircle className="h-3.5 w-3.5" /> 已关闭 {closeCnt}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <GitPullRequest className="h-3.5 w-3.5" /> 开放 PR {openPRCnt}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <MessageSquare className="h-3.5 w-3.5" /> 总评论 {totalCmt}
      </span>
    </div>
  );
}

function IssueRow({ issue, onClick }: { issue: GitHubIssue; onClick: (url: string) => void }) {
  const isPR = !!issue.pull_request;
  return (
    <li>
      <button
        type="button"
        onClick={() => onClick(issue.html_url)}
        className="group flex w-full flex-wrap items-center gap-x-3 gap-y-2 py-4 text-left"
      >
        {isPR ? (
          <GitPullRequest className="h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <AlertCircle className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground group-hover:underline">
          {issue.title}
        </span>
        {issue.labels.slice(0, 3).map((lb) => (
          <span
            key={lb.name}
            className="rounded-full px-2 py-0.5 text-[11px]"
            style={{ backgroundColor: `#${lb.color}20`, color: getContrastColor(lb.color) }}
          >
            {lb.name}
          </span>
        ))}
        <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
          <span>{issue.user.login}</span>
          <span>{formatTimeAgo(issue.updated_at)}</span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="h-3.5 w-3.5" />
            {issue.comments}
          </span>
          <Badge variant={issue.state === "open" ? "default" : "secondary"} className="text-[11px]">
            {isPR ? "PR" : issue.state === "open" ? "开放" : "已关闭"}
          </Badge>
        </span>
      </button>
    </li>
  );
}
export default function GitHubIssuesList({
  owner,
  repo,
  backHref = ".",
}: {
  owner: string;
  repo: string;
  backHref?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [issues, setIssues] = useState<GitHubIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationInfo>({
    currentPage: 1,
    totalPages: 1,
    itemsPerPage: 20,
  });
  useEffect(() => {
    const page = parseInt(searchParams.get("page") || "1", 10);
    if (!isNaN(page) && page > 0) setPagination((p) => ({ ...p, currentPage: page }));
  }, [searchParams]);
  useEffect(() => {
    const cacheKey = `gh:${owner}/${repo}/issues/page/${pagination.currentPage}/${pagination.itemsPerPage}`;
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      const { _ts, data } = JSON.parse(cached);
      if (Date.now() - _ts < 30_000) {
        setIssues(data);
        setLoading(false);
        return;
      }
    }
    const controller = new AbortController();
    const url = new URL(`https://api.github.com/repos/${owner}/${repo}/issues`);
    url.searchParams.set("state", "all");
    url.searchParams.set("per_page", String(pagination.itemsPerPage));
    url.searchParams.set("page", String(pagination.currentPage));

    fetch(url.toString(), {
      headers: { Accept: "application/vnd.github.v3+json" },
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const link = r.headers.get("Link");
        setPagination((p) => ({
          ...p,
          totalPages: calcTotalPages(link),
        }));
        return r.json() as Promise<GitHubIssue[]>;
      })
      .then((data: GitHubIssue[]) => {
        setIssues(data);
        sessionStorage.setItem(cacheKey, JSON.stringify({ _ts: Date.now(), data }));
        setLoading(false);
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : String(e));
        setLoading(false);
      });
  }, [owner, repo, pagination.currentPage, pagination.itemsPerPage]);
  const handlePage = (page: number) => {
    if (page < 1 || page > pagination.totalPages) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    router.push(`?${params.toString()}`);
  };
  const handleIssueClick = (url: string) => {
    const num = url.split("/").pop();
    if (num) router.push(`${backHref}/issues/${num}`);
  };
  const openCnt = issues.filter((i) => i.state === "open" && !i.pull_request).length;
  const closeCnt = issues.filter((i) => i.state === "closed" && !i.pull_request).length;
  const openPRCnt = issues.filter((i) => i.state === "open" && !!i.pull_request).length;
  const totalCmt = issues.reduce((a, i) => a + i.comments, 0);
  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-foreground/40" />
      </div>
    );
  if (error && !issues.length)
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Card>
          <CardContent className="space-y-4 p-8 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-destructive" />
            <p className="text-muted-foreground">{error}</p>
            <Button onClick={() => location.reload()}>重新加载</Button>
          </CardContent>
        </Card>
      </div>
    );
  return (
    <main className="min-h-screen bg-background py-12 md:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-foreground/10 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <Link
                href={backHref}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> 返回下载页面
              </Link>
              <span className="font-mono text-[11px] text-muted-foreground">
                {owner}/{repo}
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              问题与反馈
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => location.reload()}
              className="text-muted-foreground hover:text-foreground"
            >
              刷新
            </button>
            <a
              href={`https://github.com/${owner}/${repo}/issues/new`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-foreground hover:underline"
            >
              新建 Issue <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        <StatsBar openCnt={openCnt} closeCnt={closeCnt} openPRCnt={openPRCnt} totalCmt={totalCmt} />

        <section className="mt-10">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-primary uppercase">
            01 / Issues
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            全部条目
          </h2>
          <div className="mt-4">
            <Pagination
              total={pagination.totalPages}
              current={pagination.currentPage}
              onPage={handlePage}
            />
          </div>
          {issues.length === 0 ? (
            <p className="mt-6 border-y border-foreground/10 py-10 text-center text-sm text-muted-foreground">
              暂无条目
            </p>
          ) : (
            <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
              {issues.map((issue) => (
                <IssueRow key={issue.id} issue={issue} onClick={handleIssueClick} />
              ))}
            </ul>
          )}
          <div className="mt-6">
            <Pagination
              total={pagination.totalPages}
              current={pagination.currentPage}
              onPage={handlePage}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
