import type { Metadata } from "next";
import { Suspense } from "react";
import GitHubIssuesList from "@/components/github-issues-list";
import { IssuesListSkeleton } from "@/components/ui/skeleton-templates";

export const metadata: Metadata = {
  title: "整合包问题反馈",
  robots: { index: false, follow: true },
};

const MODPACK_REPO = {
  owner: "EndlessPixel",
  repo: "EndlessPixel-Modpack",
  backHref: "/downloads/modpack",
};

export default function IssuesPage() {
  return (
    <Suspense fallback={<IssuesListSkeleton />}>
      <GitHubIssuesList
        owner={MODPACK_REPO.owner}
        repo={MODPACK_REPO.repo}
        backHref={MODPACK_REPO.backHref}
      />
    </Suspense>
  );
}
