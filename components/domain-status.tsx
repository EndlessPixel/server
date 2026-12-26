import { DOMAINS, domainProgress, formatDomainDate, type DomainProgress } from "@/lib/domains";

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
    <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
      {DOMAINS.map((domain) => {
        const progress = domainProgress(domain, now);
        const tone = toneFor(progress);
        // 用未取整的百分比切段，避免三段宽度相加溢出或留缝；aria 才取整展示
        const usedPercent = progress.elapsedRatio * 100;
        const longPercent = progress.longTermRatio * 100;
        const nearPercent = Math.max(0, 100 - usedPercent - longPercent);

        return (
          <li key={domain.name} className="py-4">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-foreground">{domain.name}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {domain.registrar} · {domain.cost}
                </p>
              </div>
              <span className={`shrink-0 text-sm font-semibold ${tone.text}`}>
                {progress.expired ? "已过期" : `剩 ${progress.daysLeft} 天`}
              </span>
            </div>

            <div
              className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-secondary"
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

            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 text-xs text-muted-foreground">
              <span>{formatDomainDate(domain.since)}</span>
              <span>{formatDomainDate(domain.until)}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
