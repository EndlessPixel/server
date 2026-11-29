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

/** 时区偏移的展示文案：0 → "UTC"，正负 → "UTC+8" / "UTC-5" */
export function tzLabel(offset: number): string {
  return offset === 0 ? "UTC" : `UTC${offset > 0 ? "+" : ""}${offset}`;
}

/**
 * /status 历史数据的时区切换器（UTC-12 ~ UTC+12）。
 *
 * 值存模块级 store，页面上所有时间线（含明细弹层里的采样时间）
 * 都会跟着重排；选择结果记入 localStorage，下次访问自动恢复。
 *
 * 用折叠弹层代替原生 select：25 个选项在手机上原生下拉会整屏展开，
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
