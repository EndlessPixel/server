import Image from "next/image";
import { Download, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { ResourcePack } from "@/lib/resource-packs";

/** 单个资源包卡片：独立下载页复用，避免和下载总览的入口卡片混在一起。 */
export function ResourcePackCard({ pack }: { pack: ResourcePack }) {
  return (
    <Card className="rounded-2xl border-foreground/12 bg-card backdrop-blur-sm dark:border-foreground/16">
      <CardContent className="flex flex-col gap-5 p-6 sm:flex-row">
        <Image
          src={pack.icon}
          alt={`${pack.name} 图标`}
          width={80}
          height={80}
          unoptimized={pack.unoptimizedIcon}
          className="h-20 w-20 shrink-0 rounded-xl border border-foreground/10"
          style={{ imageRendering: "pixelated" }}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-foreground">{pack.name}</h3>
            <Badge variant="secondary" className="text-xs">
              v{pack.version}
            </Badge>
            <Badge
              variant="outline"
              className={
                pack.serverProvided
                  ? "border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground"
              }
            >
              {pack.serverProvided ? "服务器自动提供" : "可选安装"}
            </Badge>
          </div>
          <p className="mt-1 text-sm font-medium text-foreground/80">{pack.role}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{pack.description}</p>
          <p className="mt-3 text-xs text-muted-foreground/80">
            {pack.size} · 资源包格式 {pack.format}
            {pack.external ? " · 外部下载" : ""}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild>
              <a
                href={pack.file}
                download={pack.external ? undefined : true}
                target={pack.external ? "_blank" : undefined}
                rel={pack.external ? "noopener noreferrer" : undefined}
              >
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                {pack.external ? "前往下载" : "下载资源包"}
              </a>
            </Button>
            {pack.source && (
              <Button asChild variant="outline">
                <a href={pack.source} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="mr-2 h-4 w-4" aria-hidden="true" />
                  GitHub 仓库
                </a>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
