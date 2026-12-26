"use client";

import { useState, useEffect } from "react";
import { DownloadSection } from "@/components/download-section-launcher";
import { GithubIcon } from "@/components/icons";
import { BackButton } from "@/components/help-section";
import { PageHeader, ContentContainer } from "@/components/page-primitives";
import { Button } from "@/components/ui/button";

export default function CustomDownloadsPage() {
  const [repoUrl, setRepoUrl] = useState("");
  const [submittedUrl, setSubmittedUrl] = useState("");
  const [recentRepos, setRecentRepos] = useState<{ owner: string; repo: string; url: string }[]>(
    [],
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem("custom-downloads-recent");
      if (stored) {
        setRecentRepos(JSON.parse(stored));
      }
    } catch {}
  }, []);

  const saveRecent = (owner: string, repo: string, url: string) => {
    const updated = [{ owner, repo, url }, ...recentRepos.filter((r) => r.url !== url)].slice(0, 5);
    setRecentRepos(updated);
    localStorage.setItem("custom-downloads-recent", JSON.stringify(updated));
  };

  const parseRepo = (input: string): { owner: string; repo: string } | null => {
    const trimmed = input.trim();
    // owner/repo
    const shortMatch = trimmed.match(/^([a-zA-Z0-9._-]+)\/([a-zA-Z0-9._-]+)$/);
    if (shortMatch) return { owner: shortMatch[1], repo: shortMatch[2] };
    // full GitHub URL
    const urlMatch = trimmed.match(/github\.com\/([a-zA-Z0-9._-]+)\/([a-zA-Z0-9._-]+)/);
    if (urlMatch) return { owner: urlMatch[1], repo: urlMatch[2] };
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseRepo(repoUrl);
    if (parsed) {
      saveRecent(parsed.owner, parsed.repo, repoUrl);
      setSubmittedUrl(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}/releases`);
    }
  };

  const isValid = parseRepo(repoUrl) !== null;

  return (
    <ContentContainer className="py-12 md:py-20">
      <PageHeader
        title="自定义 GitHub 下载"
        description="输入 GitHub 仓库地址，列出 Release 并提供镜像下载。"
        actions={<BackButton href="/downloads" label="返回下载页面" />}
      />

      <form onSubmit={handleSubmit} className="mb-10 flex flex-col gap-3 sm:flex-row">
        <input
          id="repo-input"
          type="text"
          value={repoUrl}
          onChange={(e) => setRepoUrl(e.target.value)}
          placeholder="输入 GitHub 仓库地址或 owner/repo..."
          className="h-10 min-w-0 flex-1 rounded-xl border border-foreground/10 bg-card px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none"
        />
        <Button type="submit" disabled={!isValid} className="rounded-xl px-5">
          <GithubIcon className="h-4 w-4" />
          获取 Releases
        </Button>
      </form>

      {recentRepos.length > 0 && !submittedUrl && (
        <div className="mb-10 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">最近使用</span>
          {recentRepos.map((r) => (
            <button
              key={r.url}
              type="button"
              onClick={() => {
                setRepoUrl(r.url);
                setSubmittedUrl(`https://api.github.com/repos/${r.owner}/${r.repo}/releases`);
              }}
              className="rounded-lg border border-foreground/10 bg-card px-2.5 py-1 text-muted-foreground hover:text-foreground"
            >
              {r.owner}/{r.repo}
            </button>
          ))}
        </div>
      )}

      {submittedUrl ? (
        <DownloadSection githubApiUrl={submittedUrl} requestTimeout={15000} />
      ) : (
        <p className="border-t border-foreground/10 pt-6 text-sm text-muted-foreground">
          支持 owner/repo 格式或完整 GitHub 链接。
        </p>
      )}
    </ContentContainer>
  );
}
