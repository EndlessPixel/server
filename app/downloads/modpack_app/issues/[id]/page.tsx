import type { Metadata } from "next";
import GitHubIssueDetail from "@/components/github-issue-detail";

export const metadata: Metadata = {
  title: "整合包下载工具问题详情",
  robots: { index: false, follow: true },
};

const MODPACK_APP_REPO = {
  owner: "EndlessPixel",
  repo: "EndlessPixel-ModpackAPP",
};

export default function IssueDetailPage() {
  return <GitHubIssueDetail owner={MODPACK_APP_REPO.owner} repo={MODPACK_APP_REPO.repo} />;
}
