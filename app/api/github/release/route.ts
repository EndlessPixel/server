import { NextRequest, NextResponse } from "next/server";
import { GITHUB_REPO_PATTERN, githubFetch } from "@/lib/github";
import {
  availableModpackVersions,
  branchOfRelease,
  fetchReleaseList,
  formatOfTag,
  selectReleaseByVersion,
  type GitHubReleaseItem,
  type ModpackBranch,
} from "@/lib/modpack-releases";

/**
 * GitHub Release 代理：
 * - `?repo=owner/name` → 最新发布（保持原行为）
 * - `?repo=owner/name&version=26.3&branch=main` → 按 MC 版本/完整 tag/Real 代号选发布
 * - `?repo=owner/name&versions=1` → 可用版本清单（含格式与分支）
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const repo = sp.get("repo");

  if (!repo || !GITHUB_REPO_PATTERN.test(repo)) {
    return NextResponse.json(
      { error: "Missing or invalid repo. Usage: ?repo=owner/name" },
      { status: 400 },
    );
  }

  const version = sp.get("version")?.trim();
  const branchParam = sp.get("branch")?.trim().toLowerCase();
  const branch: ModpackBranch | undefined =
    branchParam === "main" || branchParam === "real" ? branchParam : undefined;
  if (branchParam && !branch) {
    return NextResponse.json({ error: "无效的 branch 参数（应为 main 或 real）" }, { status: 400 });
  }
  if (sp.get("versions") === "1") {
    try {
      const releases = await fetchReleaseList(repo);
      return NextResponse.json(
        { versions: availableModpackVersions(releases) },
        { status: 200, headers: { "Cache-Control": "public, max-age=300" } },
      );
    } catch (error) {
      console.error("GitHub release versions proxy error:", error);
      return NextResponse.json({ error: "Failed to fetch GitHub releases" }, { status: 502 });
    }
  }

  if (version && !/^[a-zA-Z0-9._-]{1,40}$/.test(version)) {
    return NextResponse.json({ error: "无效的 version 参数" }, { status: 400 });
  }

  try {
    let d: Record<string, unknown>;
    let rateLimitRemaining = "";

    if (version || branch) {
      const releases = await fetchReleaseList(repo);
      const picked = version
        ? selectReleaseByVersion(releases, version, branch)
        : branch
          ? (releases.find((r) => branchOfRelease(r) === branch) ?? null)
          : null;
      const catalog = availableModpackVersions(releases).filter(
        (v) => !branch || v.branch === branch,
      );
      if (!picked) {
        return NextResponse.json(
          {
            error: version
              ? `未找到 ${version}${branch ? `（${branch} 分支）` : ""} 对应的发布`
              : "未找到对应分支的发布",
            versions: catalog.map((v) => `${v.branch}/${v.tag}`),
          },
          { status: 404 },
        );
      }
      d = picked as Record<string, unknown>;
    } else {
      const response = await githubFetch(`https://api.github.com/repos/${repo}/releases/latest`);
      rateLimitRemaining = response.headers.get("X-RateLimit-Remaining") || "";
      if (!response.ok) {
        const message =
          response.status === 404
            ? "仓库或 Release 不存在"
            : response.status === 403
              ? "GitHub API 速率限制或无权访问"
              : `GitHub API 返回 ${response.status}`;
        return NextResponse.json(
          { error: message, status: response.status },
          { status: response.status === 404 ? 404 : 502 },
        );
      }
      d = (await response.json()) as Record<string, unknown>;
    }

    const assets = Array.isArray(d.assets)
      ? (d.assets as Array<{ name?: string; browser_download_url?: string; size?: number }>).map(
          (a) => ({
            name: a.name || "",
            url: a.browser_download_url || "",
            size: a.size ?? 0,
          }),
        )
      : [];

    return NextResponse.json(
      {
        tag_name: d.tag_name || "",
        name: d.name || d.tag_name || "",
        html_url: d.html_url || "",
        published_at: d.published_at || null,
        prerelease: Boolean(d.prerelease),
        draft: Boolean(d.draft),
        body: typeof d.body === "string" ? d.body : "",
        branch: branchOfRelease(d as GitHubReleaseItem),
        format: formatOfTag(String(d.tag_name || "")),
        assets,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=300",
          "X-RateLimit-Remaining": rateLimitRemaining,
        },
      },
    );
  } catch (error) {
    console.error("GitHub release proxy error:", error);
    return NextResponse.json({ error: "Failed to fetch GitHub release" }, { status: 500 });
  }
}
