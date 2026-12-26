"use client";

import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import { DownloadSection } from "@/components/download-section-launcher";
import { BackButton, HelpSection } from "@/components/help-section";
import { PageHeader, ContentContainer } from "@/components/page-primitives";
import { DownloadCardSkeleton } from "@/components/ui/skeleton-templates";

export interface LauncherDownloadPageProps {
  repoOwner: string;
  repoName: string;
  description?: string;
  issuesHref: string;
  introCards?: { title: string; desc: string; icon: ReactNode }[];
}

export function LauncherDownloadPage({
  description,
  repoOwner,
  repoName,
  issuesHref,
  introCards = [],
}: LauncherDownloadPageProps) {
  const repoUrl = `https://github.com/${repoOwner}/${repoName}`;

  return (
    <ContentContainer className="py-12 md:py-20">
      <PageHeader
        title={`${repoOwner} / ${repoName}`}
        description={description}
        actions={<BackButton href="/downloads" label="返回下载页面" />}
      />

      {introCards.length > 0 && (
        <div className="mb-12 grid gap-6 sm:grid-cols-3">
          {introCards.map((card, i) => (
            <div key={i} className="border-t border-foreground/10 pt-4">
              <h3 className="text-sm font-semibold text-foreground">{card.title}</h3>
              <p className="mt-2 text-xs leading-relaxed whitespace-pre-line text-muted-foreground">
                {card.desc}
              </p>
            </div>
          ))}
        </div>
      )}

      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <DownloadCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <DownloadSection
          githubApiUrl={`https://api.github.com/repos/${repoOwner}/${repoName}/releases`}
          itemsPerPage={20}
        />
      </Suspense>

      <HelpSection githubIssueUrl={`${repoUrl}/issues`}>
        <a href={repoUrl} target="_blank" rel="noopener noreferrer">
          直达仓库 <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <Link href={issuesHref}>
          Issue 列表 <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </HelpSection>

      <p className="mt-4 text-xs text-muted-foreground">
        外部资源的问题请联系对应作者，我们不对此部分负责，仅提供下载服务。
      </p>
    </ContentContainer>
  );
}
