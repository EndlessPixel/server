import type { Metadata } from "next";
import { Suspense } from "react";
import GitHubIssuesList from "@/components/github-issues-list";

export const metadata: Metadata = {
  title: "整合包下载工具问题反馈",
  robots: { index: false, follow: true },
};

const MODPACK_APP_REPO = {
  owner: "EndlessPixel",
  repo: "EndlessPixel-ModpackAPP",
  backHref: "/downloads/modpack_app",
};

export default function IssuesPage() {
  return (
    <Suspense fallback={<div>加载Issue列表中...</div>}>
      <GitHubIssuesList
        owner={MODPACK_APP_REPO.owner}
        repo={MODPACK_APP_REPO.repo}
        backHref={MODPACK_APP_REPO.backHref}
      />
    </Suspense>
  );
}
