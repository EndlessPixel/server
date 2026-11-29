"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { TZ_OFFSETS } from "@/lib/status-history";
import { getTzOffset, restoreTzOffset, setTzOffset, subscribeTzOffset } from "@/lib/tz-store";

/** 时区偏移的展示文案：0 → "UTC"，正负 → "UTC+8" / "UTC-5" */
export function tzLabel(offset: number): string {
  return offset === 0 ? "UTC" : `UTC${offset > 0 ? "+" : ""}${offset}`;
}

/**
 * /status 历史数据的时区切换器（UTC-12 ~ UTC+12）。
 *
 * 值存模块级 store，页面上所有时间线（含明细弹层里的采样时间）
 * 都会跟着重排；选择结果记入 localStorage，下次访问自动恢复。
 */
export function StatusTzSelect() {
  const [tz, setTz] = useState(0);

  useEffect(() => {
    restoreTzOffset();
    setTz(getTzOffset());
    return subscribeTzOffset(setTz);
  }, []);

  return (
    <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      时区
      <select
        value={tz}
        onChange={(event) => setTzOffset(Number(event.target.value))}
        className="rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        aria-label="检测数据的显示时区"
      >
        {TZ_OFFSETS.map((offset) => (
          <option key={offset} value={offset}>
            {tzLabel(offset)}
          </option>
        ))}
      </select>
    </label>
  );
}
