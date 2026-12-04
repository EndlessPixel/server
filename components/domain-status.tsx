import { Card, CardContent } from "@/components/ui/card";
import { DOMAINS, domainProgress, formatDomainDate, type DomainProgress } from "@/lib/domains";

/**
 * 域名到期状态 —— 纯展示的服务端组件。
 *
 * 进度条分三段：左段灰色 = 已用时间；右段着色 = 剩余时间，其中超过一年的部分用深绿色。
 * 这样「还剩多少」是靠颜色和长度一起表达的，不用读数字也能看出来。
 */

/** 剩余 120 天内标黄（该准备续费了），30 天内标红；已过期直接红 */
function toneFor(progress: DomainProgress): { bar: string; text: string } {
  if (progress.expired || progress.daysLeft <= 30) {
    return { bar: "bg-red-500", text: "text-red-600 dark:text-red-400" };
  }
  if (progress.daysLeft <= 120) {
    return { bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" };
  }
  return { bar: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400" };
}

export function DomainStatus() {
  const now = Date.now();

  return (
    <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
      {DOMAINS.map((domain) => {
        const progress = domainProgress(domain, now);
        const tone = toneFor(progress);
        // 用未取整的百分比切段，避免三段宽度相加溢出或留缝；aria 才取整展示
        const usedPercent = progress.elapsedRatio * 100;
        const longPercent = progress.longTermRatio * 100;
        const nearPercent = Math.max(0, 100 - usedPercent - longPercent);

        return (
          <Card
            key={domain.name}
            className="rounded-2xl border-foreground/8 bg-card backdrop-blur-sm"
          >
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-foreground">{domain.name}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {domain.registrar} · {domain.cost}
                  </p>
                </div>
                <span className={`shrink-0 text-sm font-semibold ${tone.text}`}>
                  {progress.expired ? "已过期" : `剩 ${progress.daysLeft} 天`}
                </span>
              </div>

              <div
                className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-secondary"
                role="progressbar"
                aria-label={`${domain.name} 有效期已用 ${Math.round(usedPercent)}%，其中剩余超过一年 ${Math.round(longPercent)}%`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(usedPercent)}
              >
                {/* 过期后剩余段宽度为 0，已用段必须跟着转红，否则整条会变成一片灰看不出异常 */}
                <div
                  className={`h-full ${progress.expired ? tone.bar : "bg-muted-foreground/30"}`}
                  style={{ width: `${usedPercent}%` }}
                />
                <div className={`h-full ${tone.bar}`} style={{ width: `${nearPercent}%` }} />
                {longPercent > 0 && (
                  <div
                    className="h-full bg-emerald-700"
                    style={{ width: `${longPercent}%` }}
                    title="剩余超过一年"
                  />
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>{formatDomainDate(domain.since)}</span>
                {longPercent > 0 && (
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-sm bg-emerald-700" aria-hidden="true" />
                    深绿 = 剩余超过一年
                  </span>
                )}
                <span>{formatDomainDate(domain.until)}</span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
