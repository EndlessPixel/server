"use client";
import { useCallback, useEffect, useState } from "react";
import { intervalToDuration } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

const START_DATE = new Date(2024, 8, 16);
const UPDATE_INTERVAL = 1000;

/**
 * 共享心跳。
 * RunningDuration 在 footer / about / contact / AI 卡片等多处同时挂载，
 * 每个实例各自 setInterval 会产生多个 1s 定时器；这里收敛为全局唯一一个，
 * 最后一个订阅者卸载时自动清理。
 */
const tickListeners = new Set<() => void>();
let tickTimer: ReturnType<typeof setInterval> | null = null;

function subscribeTick(listener: () => void) {
  tickListeners.add(listener);
  if (!tickTimer) {
    tickTimer = setInterval(() => {
      tickListeners.forEach((l) => l());
    }, UPDATE_INTERVAL);
  }
  return () => {
    tickListeners.delete(listener);
    if (tickListeners.size === 0 && tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
  };
}

export type DurationLang = "zh-CN" | "en-US";

const DURATION_TEXT = {
  "zh-CN": {
    normal: ["年", "月", "天", "时", "分", "秒"],
    compact: ["y", "m", "d", "h", "m", "s"],
    justCreated: "刚刚创立",
    loading: "加载中...",
  },
  "en-US": {
    normal: ["y", "mo", "d", "h", "m", "s"],
    compact: ["y", "m", "d", "h", "m", "s"],
    justCreated: "Just founded",
    loading: "Loading...",
  },
} as const;

const formatNumber = (num: number): string => num.toString().padStart(2, "0");

const joinDuration = (start: Date, lang: DurationLang, style: "normal" | "compact"): string => {
  const dur = intervalToDuration({ start, end: new Date() });
  const units = DURATION_TEXT[lang][style];
  const values = [dur.years, dur.months, dur.days, dur.hours, dur.minutes, dur.seconds];
  const parts = values.map((v, i) => (v ? `${v}${units[i]}` : "")).filter(Boolean);
  return parts.length ? parts.join(" ") : DURATION_TEXT[lang].justCreated;
};

const formatDurationPrecise = (lang: DurationLang): string => {
  const dur = intervalToDuration({ start: START_DATE, end: new Date() });
  if (lang === "en-US") {
    return `${dur.years || 0}y ${dur.months || 0}mo ${dur.days || 0}d ${formatNumber(dur.hours || 0)}h ${formatNumber(dur.minutes || 0)}m ${formatNumber(dur.seconds || 0)}s`;
  }
  return `${dur.years || 0}年 ${dur.months || 0}月 ${dur.days || 0}天 ${formatNumber(dur.hours || 0)}时 ${formatNumber(dur.minutes || 0)}分 ${formatNumber(dur.seconds || 0)}秒`;
};

interface RunningDurationProps {
  format?: "normal" | "compact" | "precise";
  className?: string;
  showIcon?: boolean;
  startDate?: Date;
  size?: "sm" | "md" | "lg" | "xl";
  lang?: DurationLang;
}

const sizeClasses = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-xl",
  xl: "text-2xl",
};

export function RunningDuration({
  format = "normal",
  className = "",
  showIcon = false,
  startDate = START_DATE,
  size = "xl",
  lang = "zh-CN",
}: RunningDurationProps) {
  /** 仅用于驱动重渲染，实际时间在渲染时实时计算 */
  const [, setTick] = useState(0);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    return subscribeTick(() => setTick((t) => t + 1));
  }, []);

  const getFormattedDuration = useCallback((): string => {
    if (startDate !== START_DATE) return joinDuration(startDate, lang, "normal");
    if (format === "compact") return joinDuration(START_DATE, lang, "compact");
    if (format === "precise") return formatDurationPrecise(lang);
    return joinDuration(START_DATE, lang, "normal");
  }, [format, startDate, lang]);

  if (!isClient) {
    return (
      <div
        className={`flex items-center gap-2 ${className}`}
        role="status"
        aria-label={DURATION_TEXT[lang].loading}
      >
        <Skeleton className={`h-[1em] w-28 bg-current/15 ${sizeClasses[size]}`} />
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {showIcon && (
        <svg
          className={`${sizeClasses[size]} text-muted-foreground`}
          xmlns="http://www.w3.org/2000/svg"
          width="1em"
          height="1em"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      )}
      {/* 用 text-inherit 而不是 text-foreground：本组件同时用在浅色卡片和
          bg-black 的页脚里，硬编码主题色会让页脚在浅色模式下变成黑字。 */}
      <p className={`font-bold text-inherit ${sizeClasses[size]}`}>{getFormattedDuration()}</p>
    </div>
  );
}
