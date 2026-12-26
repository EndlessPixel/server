"use client";

import { useEffect, useState } from "react";
import { Loader2, Signal, Users } from "lucide-react";

type McStatus = {
  online: boolean | null;
  players: number | null;
  max: number | null;
  version: string | null;
  ping: number | null;
};

const INITIAL: McStatus = {
  online: null,
  players: null,
  max: null,
  version: null,
  ping: null,
};

/** 关于页主服实时状态：在线 / 人数 / 延迟 / 核心版本；上游失败时只留空，不编造数值。 */
export function AboutMcStatus() {
  const [status, setStatus] = useState<McStatus>(INITIAL);

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);

    (async () => {
      try {
        const res = await fetch("/api/mcserver/epmc", { signal: controller.signal });
        const mc = await res.json();
        if (!alive) return;
        setStatus({
          online: typeof mc?.online === "boolean" ? mc.online : null,
          players: typeof mc?.players?.online === "number" ? mc.players.online : null,
          max: typeof mc?.players?.max === "number" ? mc.players.max : null,
          version:
            typeof mc?.version === "string"
              ? mc.version
              : typeof mc?.version?.name === "string"
                ? mc.version.name
                : null,
          ping: null,
        });
      } catch {
        // 上游不可达，保持检测中占位不显示假状态
      } finally {
        clearTimeout(timer);
      }
    })();

    fetch("/api/ping/epmc", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((pg) => {
        if (!alive || !pg) return;
        const ping =
          typeof pg?.data?.ping === "number"
            ? pg.data.ping
            : typeof pg?.ping === "number"
              ? pg.ping
              : typeof pg?.avg === "number"
                ? pg.avg
                : null;
        if (typeof ping === "number") {
          setStatus((prev) => ({ ...prev, ping: Math.round(ping) }));
        }
      })
      .catch(() => {});

    return () => {
      alive = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
      <span className="inline-flex items-center gap-1.5 font-medium">
        {status.online === null ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
            <span className="text-muted-foreground">状态检测中</span>
          </>
        ) : (
          <>
            <span
              className={`h-2 w-2 rounded-full ${status.online ? "bg-primary" : "bg-destructive"}`}
            />
            <span className={status.online ? "text-primary" : "text-destructive"}>
              {status.online ? "在线" : "离线"}
            </span>
          </>
        )}
      </span>
      {status.players !== null && (
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <Users className="h-3.5 w-3.5" />
          在线 {status.players}
          {status.max !== null ? ` / ${status.max}` : ""}
        </span>
      )}
      {status.ping !== null && (
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <Signal className="h-3.5 w-3.5" />
          {status.ping} ms
        </span>
      )}
      {status.version && <span className="font-mono text-muted-foreground">{status.version}</span>}
    </div>
  );
}
