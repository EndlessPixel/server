import type { Metadata } from "next";
import GitHubIssueDetail from "@/components/github-issue-detail";

export const metadata: Metadata = {
  title: "整合包问题详情",
  robots: { index: false, follow: true },
};

const MODPACK_REPO = {
  owner: "EndlessPixel",
  repo: "EndlessPixel-Modpack",
};

export default function IssueDetailPage() {
  return <GitHubIssueDetail owner={MODPACK_REPO.owner} repo={MODPACK_REPO.repo} />;
}
