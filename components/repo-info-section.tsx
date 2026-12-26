"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Clock, ExternalLink, RefreshCw } from "lucide-react";
import { GithubIcon } from "@/components/icons";
import { formatCount, formatDate, formatSize, formatTimeAgo, languageColor } from "@/lib/format";

/** 仓库坐标 */
const REPO_OWNER = "EndlessPixel";
const REPO_NAME = "server";
const REPO_API = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}`;
const REPO_HTML = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;

/** 提交历史拉取条数 */
const COMMIT_PAGE_SIZE = 15;
/** 单次请求超时（毫秒） */
const REQUEST_TIMEOUT = 8000;
/** 数据缓存时长（毫秒）：避免每次进页面都打 GitHub API */
const CACHE_TTL = 60_000;

/* ------------------------------ 类型定义 ------------------------------ */

type RepoData = {
  full_name: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  subscribers_count: number;
  open_issues_count: number;
  size: number; // KB
  language: string | null;
  default_branch: string;
  license: { spdx_id: string; name: string } | null;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  topics?: string[];
};

type Contributor = {
  login: string;
  avatar_url: string;
  html_url: string;
  contributions: number;
};

type Release = {
  tag_name: string;
  name: string;
  html_url: string;
  published_at: string;
  body?: string;
};

type Commit = {
  sha: string;
  html_url: string;
  commit: { message: string; author: { name: string; date: string } };
  author: { login: string; avatar_url: string } | null;
};

type Snapshot = {
  repo: RepoData | null;
  contributors: Contributor[];
  languages: Record<string, number>;
  release: Release | null;
  commits: Commit[];
  /** 各端点是否成功，用于部分降级展示 */
  errors: string[];
};

/* ------------------------------ 工具函数 ------------------------------ */

/** 经 /api/gh_api 代理请求 GitHub（服务端带 GH_TOKEN，避免未鉴权限流） */
async function ghFetch<T>(url: string): Promise<T> {
  const res = await fetch(`/api/gh_api?url=${encodeURIComponent(url)}`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  // GitHub 限流/错误时返回对象而非数组，这里统一识别
  if (json && typeof json === "object" && !Array.isArray(json) && json.message) {
    throw new Error(String(json.message));
  }
  return json as T;
}

/* ------------------------------ 组件 ------------------------------ */

function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-secondary ${className}`} />;
}

const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";
const SECTION_TITLE = "mt-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl";

function StatItem({
  label,
  value,
  loading,
}: {
  label: string;
  value: string | number;
  loading: boolean;
}) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      {loading ? (
        <SkeletonBlock className="h-5 w-12" />
      ) : (
        <dd className="font-mono font-semibold text-foreground tabular-nums">{value}</dd>
      )}
    </div>
  );
}

export function RepoInfoSection() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  /** 拉取全部端点；单个失败不影响其他（Promise.allSettled） */
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [repoRes, contribRes, langRes, releaseRes, commitRes] = await Promise.allSettled([
        ghFetch<RepoData>(REPO_API),
        ghFetch<Contributor[]>(`${REPO_API}/contributors?per_page=20`),
        ghFetch<Record<string, number>>(`${REPO_API}/languages`),
        ghFetch<Release[]>(`${REPO_API}/releases?per_page=1`),
        ghFetch<Commit[]>(`${REPO_API}/commits?per_page=${COMMIT_PAGE_SIZE}`),
      ]);

      const errors: string[] = [];
      const repo = repoRes.status === "fulfilled" ? repoRes.value : null;
      const contributors =
        contribRes.status === "fulfilled" && Array.isArray(contribRes.value)
          ? contribRes.value
          : [];
      const languages =
        langRes.status === "fulfilled" && langRes.value && typeof langRes.value === "object"
          ? langRes.value
          : {};
      const release =
        releaseRes.status === "fulfilled" && Array.isArray(releaseRes.value)
          ? (releaseRes.value[0] ?? null)
          : null;
      const commits =
        commitRes.status === "fulfilled" && Array.isArray(commitRes.value) ? commitRes.value : [];

      if (repoRes.status === "rejected") errors.push("仓库信息");
      if (releaseRes.status === "rejected") errors.push("Releases");
      if (commitRes.status === "rejected") errors.push("提交历史");

      // 仓库主信息都拿不到才算整体失败
      if (!repo) throw new Error("无法获取仓库信息");

      setData({ repo, contributors, languages, release, commits, errors });
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 短时间内重复进入页面走 sessionStorage，避免频繁打接口
    const CACHE_KEY = "ep_repo_snapshot";
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { ts: number; data: Snapshot };
        if (Date.now() - parsed.ts < CACHE_TTL && parsed.data?.repo) {
          setData(parsed.data);
          setLoading(false);
          return;
        }
      }
    } catch {
      /* 缓存不可用时忽略 */
    }
    load();
  }, []);

  useEffect(() => {
    if (!data) return;
    try {
      sessionStorage.setItem("ep_repo_snapshot", JSON.stringify({ ts: Date.now(), data }));
    } catch {
      /* 忽略配额错误 */
    }
  }, [data]);

  /** 语言占比（按时长/字节数降序） */
  const langList = useMemo(() => {
    const entries = Object.entries(data?.languages ?? {});
    const total = entries.reduce((sum, [, v]) => sum + v, 0);
    if (!total) return [];
    return entries
      .sort((a, b) => b[1] - a[1])
      .map(([name, bytes]) => ({ name, percent: (bytes / total) * 100 }));
  }, [data]);

  const repo = data?.repo;

  return (
    <div className="space-y-12">
      {/* -------- 仓库头部与事实条 -------- */}
      <section>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <GithubIcon className="h-5 w-5 shrink-0 text-muted-foreground" />
              <h2 className="font-mono text-lg font-semibold text-foreground sm:text-xl">
                {REPO_OWNER} / {REPO_NAME}
              </h2>
              <a
                href={REPO_HTML}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="访问仓库"
                className="text-muted-foreground hover:text-foreground"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
            {loading && !repo ? (
              <SkeletonBlock className="mt-3 h-4 w-3/4" />
            ) : repo?.description ? (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {repo.description}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <a
              href={`${REPO_HTML}/issues`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              <AlertCircle className="h-3.5 w-3.5" /> 问题反馈
            </a>
            <button
              type="button"
              onClick={() => load()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 hover:text-foreground disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              刷新数据
            </button>
            {repo?.pushed_at && !loading && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                最后推送 {formatTimeAgo(repo.pushed_at)}
              </span>
            )}
          </div>
        </div>

        {repo?.topics && repo.topics.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {repo.topics.map((t) => (
              <span
                key={t}
                className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] text-muted-foreground"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        <dl className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-foreground/10 py-4 text-sm">
          <StatItem
            label="Stars"
            value={repo ? formatCount(repo.stargazers_count) : "—"}
            loading={loading && !repo}
          />
          <StatItem
            label="Forks"
            value={repo ? formatCount(repo.forks_count) : "—"}
            loading={loading && !repo}
          />
          <StatItem
            label="Watchers"
            value={repo ? formatCount(repo.subscribers_count) : "—"}
            loading={loading && !repo}
          />
          <StatItem
            label="开放 Issues"
            value={repo ? formatCount(repo.open_issues_count) : "—"}
            loading={loading && !repo}
          />
          <StatItem
            label="许可证"
            value={repo?.license?.spdx_id?.replace("NOASSERTION", "自定义") ?? "—"}
            loading={loading && !repo}
          />
          <StatItem
            label="仓库体积"
            value={repo ? formatSize(repo.size) : "—"}
            loading={loading && !repo}
          />
        </dl>
      </section>

      {/* -------- 01 语言构成 -------- */}
      <section>
        <p className={SECTION_LABEL}>01 / Languages</p>
        <h3 className={SECTION_TITLE}>语言构成</h3>
        <div className="mt-5">
          {loading && langList.length === 0 ? (
            <>
              <SkeletonBlock className="h-3 w-full" />
              <SkeletonBlock className="mt-3 h-4 w-1/2" />
            </>
          ) : langList.length > 0 ? (
            <>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-secondary">
                {langList.map((l) => (
                  <div
                    key={l.name}
                    style={{ width: `${l.percent}%`, backgroundColor: languageColor(l.name) }}
                    title={`${l.name} ${l.percent.toFixed(1)}%`}
                  />
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                {langList.map((l) => (
                  <span
                    key={l.name}
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: languageColor(l.name) }}
                    />
                    {l.name}
                    <span className="text-foreground/70">{l.percent.toFixed(1)}%</span>
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">暂无语言数据</p>
          )}
        </div>
      </section>

      {/* -------- 02 最新版本 -------- */}
      <section>
        <p className={SECTION_LABEL}>02 / Release</p>
        <h3 className={SECTION_TITLE}>最新版本</h3>
        <div className="mt-4">
          {loading && !data?.release ? (
            <SkeletonBlock className="h-5 w-32" />
          ) : data?.release ? (
            <div className="space-y-1">
              <a
                href={data.release.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:underline"
              >
                {data.release.tag_name}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <p className="text-xs text-muted-foreground">
                发布于 {formatDate(data.release.published_at)}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">暂无 Release</p>
          )}
        </div>
      </section>

      {/* -------- 03 提交历史 -------- */}
      <section>
        <p className={SECTION_LABEL}>03 / Commits</p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h3 className={SECTION_TITLE}>提交历史</h3>
          <a
            href={`${REPO_HTML}/commits/${repo?.default_branch ?? "main"}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            在 GitHub 查看全部 <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <div className="mt-5">
          {loading && (data?.commits?.length ?? 0) === 0 ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <SkeletonBlock className="h-4 w-3/4" />
                  <SkeletonBlock className="h-3 w-40" />
                </div>
              ))}
            </div>
          ) : (data?.commits?.length ?? 0) > 0 ? (
            <ol className="relative space-y-5 border-l border-border pl-5">
              {data!.commits.map((c) => {
                const authorName = c.author?.login ?? c.commit.author.name;
                const avatar = c.author?.avatar_url;
                return (
                  <li key={c.sha} className="relative">
                    <span className="absolute top-1.5 -left-[26px] h-2.5 w-2.5 rounded-full bg-foreground/40 ring-4 ring-background" />
                    <a
                      href={c.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="line-clamp-2 text-sm font-medium text-foreground hover:underline"
                    >
                      {c.commit.message.split("\n")[0]}
                    </a>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {avatar ? (
                        <img
                          src={avatar}
                          alt={authorName}
                          width={16}
                          height={16}
                          loading="lazy"
                          className="h-4 w-4 rounded-full bg-secondary"
                        />
                      ) : null}
                      <span className="text-foreground/70">{authorName}</span>
                      <span>·</span>
                      <span title={formatDate(c.commit.author.date)}>
                        {formatTimeAgo(c.commit.author.date)}
                      </span>
                      <span>·</span>
                      <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[11px]">
                        {c.sha.slice(0, 7)}
                      </code>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">暂无提交记录</p>
          )}
        </div>
      </section>

      {/* -------- 04 贡献者 -------- */}
      <section>
        <p className={SECTION_LABEL}>04 / Contributors</p>
        <h3 className={SECTION_TITLE}>贡献者</h3>
        <div className="mt-4">
          {loading && (data?.contributors?.length ?? 0) === 0 ? (
            <div className="flex gap-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <SkeletonBlock key={i} className="h-10 w-10 rounded-full" />
              ))}
            </div>
          ) : (data?.contributors?.length ?? 0) > 0 ? (
            <div className="flex flex-wrap gap-2">
              {data!.contributors.map((c) => (
                <a
                  key={c.login}
                  href={c.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${c.login} · ${c.contributions} 次提交`}
                  className="transition-transform hover:scale-110"
                >
                  {/* 使用原生 img：外链头像，避免 next/image 域名白名单限制 */}
                  <img
                    src={c.avatar_url}
                    alt={c.login}
                    width={40}
                    height={40}
                    loading="lazy"
                    className="h-10 w-10 rounded-full bg-secondary"
                  />
                </a>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">暂无贡献者数据</p>
          )}
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-destructive/30 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <p>
            <span className="font-medium text-foreground">仓库数据加载失败：</span>
            {error}。可能是 GitHub API 限流（未配置{" "}
            <code className="rounded bg-secondary px-1">GH_TOKEN</code> 时每小时仅 60
            次），请稍后重试。
          </p>
        </div>
      )}
    </div>
  );
}
