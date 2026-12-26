/**
 * GitHub Release 列表查询与按版本/分支筛选（服务端缓存 10 分钟）。
 *
 * 整合包存在两套版本格式与两个分支：
 * - 新版 main：`26.3-1.4`、`26.4-a3`（MC 年份编号 + 整合包迭代 / a=Alpha、b=Beta）
 * - 旧版 main：`1.21.11-v10-3.3`（MC 1.x 编号 + 世代 vN + 整合包迭代）
 * - Real 分支：`1.21.8-v7-2.3-r4`（name 为 EndlessPixel-Real4），不再维护
 *
 * 供 /api/github/release 与 EPBot 系统提示共用。
 */

import { GITHUB_REPO_PATTERN, githubFetch } from "@/lib/github";

export const MODPACK_REPO = "EndlessPixel/EndlessPixel-Modpack";

const LIST_TTL_MS = 10 * 60_000;
const cache = new Map<string, { releases: GitHubReleaseItem[]; until: number }>();
const loading = new Map<string, Promise<GitHubReleaseItem[]>>();

export type ModpackBranch = "main" | "real";
export type ModpackVersionFormat = "modern" | "legacy";

export type GitHubReleaseItem = {
  tag_name: string;
  name?: string;
  html_url?: string;
  published_at?: string | null;
  prerelease?: boolean;
  draft?: boolean;
  body?: string;
  assets?: Array<{ name?: string; browser_download_url?: string; size?: number }>;
};

export type ModpackVersionEntry = {
  mcVersion: string;
  tag: string;
  prerelease: boolean;
  branch: ModpackBranch;
  format: ModpackVersionFormat;
};

export function branchOfRelease(r: GitHubReleaseItem): ModpackBranch {
  return /real/i.test(`${r.name ?? ""} ${r.tag_name}`) ? "real" : "main";
}

/** 1.x 为旧版格式，26.x 等年份编号为新版格式 */
export function formatOfTag(tag: string): ModpackVersionFormat {
  return /^1\./.test(tag) ? "legacy" : "modern";
}

export function mcVersionOfTag(tag: string): string {
  return tag.match(/^(\d+(?:\.\d+)+)/)?.[1] ?? "";
}

/** 按数字段比较版本号，如 26.3-1.4 > 26.3-1.3；非数字段按字典序兜底 */
function compareVersionParts(a: string, b: string): number {
  const pa = a.split(/(\d+)/).filter(Boolean);
  const pb = b.split(/(\d+)/).filter(Boolean);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? "";
    const y = pb[i] ?? "";
    const nx = /^\d+$/.test(x) ? Number(x) : NaN;
    const ny = /^\d+$/.test(y) ? Number(y) : NaN;
    if (!Number.isNaN(nx) && !Number.isNaN(ny)) {
      if (nx !== ny) return nx - ny;
    } else if (x !== y) {
      return x.localeCompare(y);
    }
  }
  return 0;
}

export async function fetchReleaseList(repo: string): Promise<GitHubReleaseItem[]> {
  if (!GITHUB_REPO_PATTERN.test(repo)) throw new Error("无效的仓库名");
  const now = Date.now();
  const hit = cache.get(repo);
  if (hit && hit.until > now) return hit.releases;
  const pending = loading.get(repo);
  if (pending) return pending;

  const task = (async () => {
    const all: GitHubReleaseItem[] = [];
    // GitHub 单页上限 100，Real 分支等历史发布在后续页，需翻页拉取
    for (let page = 1; page <= 10; page++) {
      const res = await githubFetch(
        `https://api.github.com/repos/${repo}/releases?per_page=100&page=${page}`,
        { signal: AbortSignal.timeout(10_000) },
      );
      if (!res.ok) throw new Error(`GitHub API 返回 ${res.status}`);
      const json = (await res.json()) as unknown;
      if (!Array.isArray(json)) throw new Error("GitHub API 返回格式异常");
      const batch = json as GitHubReleaseItem[];
      all.push(...batch);
      if (batch.length < 100) break;
    }
    const releases = all
      .filter((r) => r && typeof r.tag_name === "string" && !r.draft)
      .sort((a, b) => compareVersionParts(b.tag_name, a.tag_name));
    cache.set(repo, { releases, until: Date.now() + LIST_TTL_MS });
    return releases;
  })().finally(() => {
    loading.delete(repo);
  });
  loading.set(repo, task);
  return task;
}

/** 每个「分支 + MC 版本」挑一个最新稳定标签（仅预发布时退回预发布） */
export function availableModpackVersions(releases: GitHubReleaseItem[]): ModpackVersionEntry[] {
  const groups = new Map<string, GitHubReleaseItem[]>();
  for (const r of releases) {
    const mc = mcVersionOfTag(r.tag_name);
    if (!mc) continue;
    const key = `${branchOfRelease(r)}:${mc}`;
    const list = groups.get(key) ?? [];
    list.push(r);
    groups.set(key, list);
  }
  return [...groups.entries()]
    .map(([key, list]) => {
      const [branch, mcVersion] = key.split(":") as [ModpackBranch, string];
      const stable = list.filter((r) => !r.prerelease);
      const picked = (stable.length > 0 ? stable : list)[0];
      return {
        mcVersion,
        tag: picked.tag_name,
        prerelease: Boolean(picked.prerelease),
        branch,
        format: formatOfTag(picked.tag_name),
      };
    })
    .sort((a, b) => compareVersionParts(b.mcVersion, a.mcVersion));
}

/**
 * 按 MC 版本、完整 tag 或 Real 代号（如 Real4）选择 Release。
 * 支持新版 26.x 与旧版 1.x 两套格式；branch 指定时只在该分支内查找。
 */
export function selectReleaseByVersion(
  releases: GitHubReleaseItem[],
  version: string,
  branch?: ModpackBranch,
): GitHubReleaseItem | null {
  const v = version.trim();
  if (!v) return null;
  const scoped = branch ? releases.filter((r) => branchOfRelease(r) === branch) : releases;

  const exact = scoped.find(
    (r) =>
      r.tag_name === v ||
      (v.toLowerCase().startsWith("real") &&
        (r.name ?? "").toLowerCase().endsWith(`-${v.toLowerCase()}`)),
  );
  if (exact) return exact;

  // 只匹配同一个 MC 版本（26.4 → 26.4-a3），不把 26.4.1-a1 当成 26.4 的结果
  const matches = scoped.filter((r) => r.tag_name === v || r.tag_name.startsWith(`${v}-`));
  if (matches.length === 0) return null;
  const stable = matches.filter((r) => !r.prerelease);
  return (stable.length > 0 ? stable : matches)[0] ?? null;
}
