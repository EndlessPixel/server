"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Calendar, User, MessageSquare, ExternalLink, AlertCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { formatTimeAgo, getContrastColor } from "@/lib/format";
import { githubProxyUrl } from "@/lib/github";

interface GitHubIssueDetail {
  id: number;
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  user: { login: string; avatar_url: string };
  created_at: string;
  updated_at: string;
  comments: number;
  labels: { name: string; color: string }[];
  state: "open" | "closed";
  pull_request?: object;
}

interface GitHubComment {
  id: number;
  user: { login: string; avatar_url: string };
  created_at: string;
  body: string;
}

const SkeletonCard = () => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div className="h-8 w-64 animate-pulse rounded bg-muted" />
      <div className="h-10 w-24 animate-pulse rounded bg-muted" />
    </div>
    <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i} className="rounded-xl border-border bg-card/60">
          <CardContent className="p-4">
            <div className="mb-2 h-4 w-16 animate-pulse rounded bg-muted-foreground/20" />
            <div className="h-6 w-24 animate-pulse rounded bg-muted-foreground/20" />
          </CardContent>
        </Card>
      ))}
    </div>
    <Card className="rounded-xl border-border bg-card/60">
      <CardContent className="space-y-4 p-6">
        <div className="h-6 w-3/4 animate-pulse rounded bg-muted-foreground/20" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted-foreground/20" />
        <div className="space-y-3">
          <div className="h-4 w-full animate-pulse rounded bg-muted-foreground/20" />
          <div className="h-4 w-full animate-pulse rounded bg-muted-foreground/20" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-muted-foreground/20" />
        </div>
      </CardContent>
    </Card>
  </div>
);

export default function GitHubIssueDetail({ owner, repo }: { owner: string; repo: string }) {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string; // Next.js 13+ app 路由
  const [issue, setIssue] = useState<GitHubIssueDetail | null>(null);
  const [comments, setComments] = useState<GitHubComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIssueDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const issueKey = `gh:issue:${id}`;
      const commentsKey = `gh:issue:${id}:comments`;
      try {
        const raw = sessionStorage.getItem(issueKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed._ts && Date.now() - parsed._ts < 30_000) {
            setIssue(parsed.data);
          }
        }
      } catch {}
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8_000);
      const issueRes = await fetch(
        githubProxyUrl(`https://api.github.com/repos/${owner}/${repo}/issues/${id}`),
        { signal: ctrl.signal },
      );
      clearTimeout(t);
      if (!issueRes.ok) throw new Error(`HTTP ${issueRes.status}`);
      const issueData: GitHubIssueDetail = await issueRes.json();
      setIssue(issueData);
      try {
        sessionStorage.setItem(issueKey, JSON.stringify({ _ts: Date.now(), data: issueData }));
      } catch {}
      const ctrl2 = new AbortController();
      const t2 = setTimeout(() => ctrl2.abort(), 8_000);
      const commentsRes = await fetch(
        githubProxyUrl(`https://api.github.com/repos/${owner}/${repo}/issues/${id}/comments`),
        { signal: ctrl2.signal },
      );
      clearTimeout(t2);
      if (commentsRes.ok) {
        const commentsData: GitHubComment[] = await commentsRes.json();
        setComments(commentsData);
        try {
          sessionStorage.setItem(
            commentsKey,
            JSON.stringify({ _ts: Date.now(), data: commentsData }),
          );
        } catch {}
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [id, owner, repo]);

  useEffect(() => {
    if (!id) return;
    fetchIssueDetail();
  }, [id, fetchIssueDetail]);

  const refreshData = () => {
    sessionStorage.removeItem(`gh:issue:${id}`);
    sessionStorage.removeItem(`gh:issue:${id}:comments`);
    fetchIssueDetail();
  };
  if (loading)
    return (
      <main className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <SkeletonCard />
        </div>
      </main>
    );
  if (error || !issue)
    return (
      <main className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <Card className="border-destructive/30 bg-destructive/10">
            <CardContent className="p-8 text-center">
              <AlertCircle className="mx-auto mb-4 h-8 w-8 text-destructive" />
              <h3 className="mb-2 text-xl font-semibold text-foreground">加载失败</h3>
              <p className="mb-6 text-muted-foreground">{error ?? "未找到问题详情"}</p>
              <div className="flex justify-center gap-3">
                <Button variant="outline" onClick={() => router.back()}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  返回
                </Button>
                <Button onClick={refreshData}>重新加载</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    );

  const isPR = !!issue.pull_request;
  const timeAgo = formatTimeAgo(issue.updated_at);

  return (
    <main className="min-h-screen bg-background py-12 md:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <header className="mb-10 border-b border-foreground/10 pb-6">
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <Link href="../issues" className="inline-flex items-center gap-1 hover:text-foreground">
              <ArrowLeft className="h-3.5 w-3.5" /> 返回问题列表
            </Link>
            <span className="font-mono">#{issue.number}</span>
          </div>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {issue.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <button
                type="button"
                onClick={refreshData}
                className="text-muted-foreground hover:text-foreground"
              >
                刷新
              </button>
              <a
                href={issue.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-foreground hover:underline"
              >
                在 GitHub 查看 <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-foreground/10 py-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5" /> {issue.user.login}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />{" "}
            {new Date(issue.created_at).toLocaleDateString("zh-CN")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" /> {issue.comments} 条评论
          </span>
          <Badge variant={issue.state === "open" ? "default" : "secondary"} className="text-[11px]">
            {isPR ? "Pull Request" : issue.state === "open" ? "开放" : "已关闭"}
          </Badge>
          {issue.labels.map((lb) => (
            <span
              key={lb.name}
              className="rounded-full px-2 py-0.5 text-[11px]"
              style={{ backgroundColor: `#${lb.color}20`, color: getContrastColor(lb.color) }}
            >
              {lb.name}
            </span>
          ))}
        </div>

        <section className="mt-10">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-primary uppercase">
            01 / Description
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            问题描述
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">最后更新 {timeAgo}</p>
          <div className="mt-5">
            {issue.body ? (
              <div className="prose prose-sm max-w-none">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeRaw]}
                  components={{
                    a: ({ node, ...props }) => {
                      void node;
                      return (
                        <a
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-foreground/70 underline hover:text-foreground"
                          {...props}
                        />
                      );
                    },
                    code: ({ className, children }) => {
                      const isBlock = /language-/.test(className ?? "");
                      return (
                        <code
                          className={
                            isBlock
                              ? "block overflow-x-auto rounded-lg bg-muted p-3 text-sm"
                              : "rounded bg-muted px-1 py-0.5 text-sm"
                          }
                        >
                          {children}
                        </code>
                      );
                    },
                  }}
                >
                  {issue.body}
                </ReactMarkdown>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">暂无问题描述</p>
            )}
          </div>
        </section>

        <section className="mt-12">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-primary uppercase">
            02 / Comments
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            讨论评论
          </h2>
          {comments.length > 0 ? (
            <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
              {comments.map((c) => (
                <li key={c.id} className="py-5">
                  <div className="flex items-center gap-3">
                    <img
                      src={c.user.avatar_url}
                      alt={c.user.login}
                      className="h-8 w-8 rounded-full border border-foreground/10"
                    />
                    <span className="text-sm font-semibold text-foreground">{c.user.login}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatTimeAgo(c.created_at)}
                    </span>
                  </div>
                  <div className="prose prose-sm mt-3 max-w-none text-foreground/80">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{c.body}</ReactMarkdown>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 border-y border-foreground/10 py-8 text-center text-sm text-muted-foreground">
              暂无评论
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
