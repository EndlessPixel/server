"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { TZ_OFFSETS } from "@/lib/status-history";
import { getTzOffset, restoreTzOffset, setTzOffset, subscribeTzOffset } from "@/lib/tz-store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** 时区偏移文案：0 → "UTC"，整点 → "UTC+8"，半小时 → "UTC+5:30" */
export function tzLabel(offset: number): string {
  if (offset === 0) return "UTC";
  const sign = offset > 0 ? "+" : "-";
  const abs = Math.abs(offset);
  const hours = Math.floor(abs);
  const minutes = Math.round((abs - hours) * 60);
  return `UTC${sign}${hours}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""}`;
}

/**
 * /status 历史数据的时区切换器（UTC-12 ~ UTC+12，30 分钟粒度）。
 *
 * 值存模块级 store，页面上所有时间线（含明细弹层里的采样时间）
 * 都会跟着重排；默认自动识别浏览器时区，手动选择后记入 localStorage。
 *
 * 用折叠弹层代替原生 select：选项在手机上原生下拉会整屏展开，
 * 这里改成锚定按钮的浮层，最多显示约一屏高度，其余滚动查看。
 */
export function StatusTzSelect() {
  const [tz, setTz] = useState(0);

  useEffect(() => {
    restoreTzOffset();
    setTz(getTzOffset());
    return subscribeTzOffset(setTz);
  }, []);

  return (
    <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
      <Clock className="size-3.5 shrink-0" aria-hidden="true" />
      时区
      <Select value={String(tz)} onValueChange={(value) => setTzOffset(Number(value))}>
        <SelectTrigger
          size="sm"
          aria-label="检测数据的显示时区"
          className="h-7 rounded-lg border-border bg-card px-2 text-xs"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {TZ_OFFSETS.map((offset) => (
            <SelectItem key={offset} value={String(offset)} className="text-xs">
              {tzLabel(offset)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
