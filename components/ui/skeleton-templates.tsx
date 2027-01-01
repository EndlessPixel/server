import type { ReactNode } from "react";
import { Skeleton } from "./skeleton";

/** 页面级骨架屏统一包装：读屏可感知“加载中”，视觉上只显示骨架占位 */
function SkeletonScreen({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">加载中…</span>
      {children}
    </div>
  );
}

// 下载卡片骨架屏（launcher-download-page 使用）
export function DownloadCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`group block rounded-2xl bg-card/80 p-6 backdrop-blur-sm ${className}`}>
      <Skeleton className="mb-4 h-12 w-12 rounded-xl" />
      <Skeleton className="mb-2 h-5 w-32" />
      <Skeleton className="mb-1 h-4 w-full" />
      <Skeleton className="mb-4 h-4 w-2/3" />
      <Skeleton className="h-3 w-16" />
    </div>
  );
}

// 登录页骨架屏（左右分栏，与 LoginContent 布局一致）
export function LoginSkeleton() {
  return (
    <SkeletonScreen className="relative flex min-h-screen bg-background">
      <aside className="relative hidden w-[46%] flex-col justify-between overflow-hidden border-r border-foreground/10 bg-gradient-to-br from-primary/[0.08] via-background to-secondary/80 p-10 lg:flex xl:p-14">
        <Skeleton className="h-8 w-32 rounded-lg" />
        <div className="max-w-md space-y-4">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-4 w-72" />
          <div className="mt-8 space-y-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-full max-w-56" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <Skeleton className="h-3 w-56" />
      </aside>

      <main className="relative flex min-h-screen w-full flex-col lg:w-[54%]">
        <div className="flex items-center justify-end px-6 py-5 sm:px-10">
          <Skeleton className="h-4 w-20" />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-8">
          <div className="w-full max-w-sm">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="mt-3 h-4 w-64" />
            <Skeleton className="mt-8 h-10 w-full rounded-xl" />
            <Skeleton className="mx-auto mt-3 h-3 w-3/4" />
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-foreground/10" />
              <Skeleton className="h-3 w-16" />
              <div className="h-px flex-1 bg-foreground/10" />
            </div>
            <Skeleton className="h-11 w-full rounded-xl" />
            <div className="mt-5 space-y-4">
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          </div>
        </div>
      </main>
    </SkeletonScreen>
  );
}

// 个人中心骨架屏（头部 + 账号卡 + 绑定卡 + 标签栏 + 基本信息面板）
export function ProfileSkeleton() {
  return (
    <SkeletonScreen className="min-h-screen bg-background">
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
        <header className="mb-10 border-b border-foreground/10 pb-6">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-3 h-9 w-40" />
          <Skeleton className="mt-3 h-4 w-64" />
        </header>

        <div className="rounded-3xl border border-primary/25 bg-card p-6 shadow-sm">
          <div className="flex items-center gap-4 sm:gap-5">
            <Skeleton className="h-16 w-16 shrink-0 rounded-2xl sm:h-20 sm:w-20" />
            <div className="min-w-0">
              <Skeleton className="h-6 w-32" />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
            <Skeleton className="ml-auto hidden h-8 w-24 shrink-0 rounded-xl sm:block" />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-foreground/10 bg-card px-6 py-4 shadow-sm">
          <div className="flex min-w-0 items-center gap-3">
            <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
            <div className="min-w-0 space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3 w-56 max-w-[50vw]" />
            </div>
          </div>
          <Skeleton className="h-8 w-24 shrink-0 rounded-xl" />
        </div>

        <div className="mt-6 grid grid-cols-5 gap-1.5 rounded-2xl bg-secondary/50 p-1.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 rounded-xl" />
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-foreground/10 bg-card p-6 shadow-sm">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-8 w-40" />
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-4 border-b border-foreground/5 pb-3 last:border-0"
                >
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-32" />
                </div>
              ))}
            </div>
            <div className="flex justify-center">
              <Skeleton className="h-[360px] w-[280px] rounded-xl" />
            </div>
          </div>
        </div>
      </main>
    </SkeletonScreen>
  );
}

// 版本发布列表骨架屏（下载工具 / 模组包加载时使用）
export function ReleasesSkeleton({
  rows = 4,
  className = "mb-10 space-y-6",
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <SkeletonScreen className={className}>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Skeleton className="h-10 flex-1 rounded-xl" />
          <Skeleton className="h-10 w-28 rounded-xl" />
          <Skeleton className="h-10 w-28 rounded-xl" />
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-foreground/10 pt-4">
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-10 w-40 rounded-xl" />
          <Skeleton className="h-10 w-40 rounded-xl" />
        </div>
      </div>
      <div className="divide-y divide-foreground/10 border-y border-foreground/10">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex flex-wrap items-center gap-4 py-4">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-3 w-2/3 max-w-sm" />
            </div>
            <Skeleton className="h-9 w-24 rounded-lg" />
          </div>
        ))}
      </div>
    </SkeletonScreen>
  );
}

// Issue 列表骨架屏（列表页 Suspense 与内部加载共用）
export function IssuesListSkeleton() {
  return (
    <SkeletonScreen>
      <main className="min-h-screen bg-background py-12 md:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <header className="mb-10 border-b border-foreground/10 pb-6">
            <div className="flex items-center gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="mt-4 h-9 w-40" />
          </header>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-foreground/10 py-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-4 w-24" />
            ))}
          </div>

          <div className="mt-10">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-3 h-7 w-32" />
            <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
              {Array.from({ length: 8 }).map((_, i) => (
                <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-4">
                  <Skeleton className="h-4 w-4 shrink-0 rounded-full" />
                  <Skeleton className="h-4 min-w-0 flex-1" />
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </SkeletonScreen>
  );
}

// 图册网格骨架屏（图册页 Suspense 与内部加载共用）
export function GalleryGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6"
      role="status"
      aria-label="加载中"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-foreground/10 bg-card">
          <Skeleton className="aspect-video w-full rounded-none" />
          <div className="space-y-2 px-4 py-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

// 实况页内容骨架屏（播放列表 + 视频区，标题由页面保留以便 SEO）
export function LiveContentSkeleton() {
  return (
    <SkeletonScreen className="flex flex-col gap-6 lg:flex-row">
      <div className="w-full lg:w-80">
        <div className="overflow-hidden rounded-2xl border border-foreground/8 bg-card shadow-sm">
          <div className="flex items-center justify-between border-b border-foreground/8 px-4 py-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-5 w-12 rounded-full" />
          </div>
          <div className="flex flex-col gap-1.5 p-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        <Skeleton className="aspect-video w-full rounded-2xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-9 w-full rounded-xl" />
        <div className="flex gap-2">
          <Skeleton className="h-10 flex-1 rounded-xl" />
          <Skeleton className="h-10 flex-1 rounded-xl" />
        </div>
      </div>
    </SkeletonScreen>
  );
}
