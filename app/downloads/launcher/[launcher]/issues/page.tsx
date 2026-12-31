import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GitHubIssuesList from "@/components/github-issues-list";
import { launcherRepos } from "@/lib/launcherMeta";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ launcher: string }>;
}): Promise<Metadata> {
  const { launcher: key } = await params;
  const meta = launcherRepos.find((r) => r.key === key);
  if (!meta) return {};
  return {
    title: `${meta.displayName} 问题反馈`,
    robots: { index: false, follow: true },
  };
}

export default async function IssuesPage({ params }: { params: Promise<{ launcher: string }> }) {
  const { launcher: key } = await params;
  const meta = launcherRepos.find((r) => r.key === key);
  if (!meta) notFound();

  return (
    <GitHubIssuesList owner={meta.owner} repo={meta.repo} backHref={`/downloads/launcher/${key}`} />
  );
}
