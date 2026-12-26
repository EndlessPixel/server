import Image from "next/image";
import { Download, ExternalLink } from "lucide-react";
import type { ResourcePack } from "@/lib/resource-packs";

/** 单个资源包行：资源包下载页复用。 */
export function ResourcePackCard({ pack }: { pack: ResourcePack }) {
  return (
    <li className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:gap-5">
      <Image
        src={pack.icon}
        alt={`${pack.name} 图标`}
        width={56}
        height={56}
        unoptimized={pack.unoptimizedIcon}
        className="h-14 w-14 shrink-0 rounded-xl border border-foreground/10"
        style={{ imageRendering: "pixelated" }}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h3 className="text-sm font-semibold text-foreground">{pack.name}</h3>
          <span className="font-mono text-[11px] text-muted-foreground">v{pack.version}</span>
          <span
            className={`text-[11px] ${
              pack.serverProvided
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-muted-foreground"
            }`}
          >
            {pack.serverProvided ? "服务器自动提供" : "可选安装"}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{pack.role}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground/80">{pack.description}</p>
        <p className="mt-1 font-mono text-[11px] text-muted-foreground/70">
          {pack.size} · 格式 {pack.format}
          {pack.external ? " · 外部下载" : ""}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-4 text-xs">
        <a
          href={pack.file}
          download={pack.external ? undefined : true}
          target={pack.external ? "_blank" : undefined}
          rel={pack.external ? "noopener noreferrer" : undefined}
          className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
        >
          <Download className="h-3.5 w-3.5" />
          {pack.external ? "前往下载" : "下载资源包"}
        </a>
        {pack.source && (
          <a
            href={pack.source}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
          >
            GitHub <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </li>
  );
}
