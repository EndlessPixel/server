import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GitHubIssueDetail from "@/components/github-issue-detail";
import { launcherRepos } from "@/lib/launcherMeta";

export const metadata: Metadata = {
  title: "问题详情",
  robots: { index: false, follow: true },
};

export default async function IssueDetailPage({
  params,
}: {
  params: Promise<{ launcher: string; id: string }>;
}) {
  const { launcher: key } = await params;
  const meta = launcherRepos.find((r) => r.key === key);
  if (!meta) notFound();

  return <GitHubIssueDetail owner={meta.owner} repo={meta.repo} />;
}
