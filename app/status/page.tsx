import Link from "next/link";
import React from "react";
import type { Metadata } from "next";
import {
  Server,
  Globe,
  Activity,
  ArrowRight,
  Bot,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { probeAllServices, type ServiceProbe, type ServiceState } from "@/lib/status-probes";
import {
  fetchStatusHistory,
  formatRatio,
  type CheckRecord,
  type ServiceHistory,
} from "@/lib/status-history";
import { UptimeStrip } from "@/components/uptime-strip";
import { StatusRefreshButton } from "@/components/status-refresh-button";
import { StatusTzSelect } from "@/components/status-tz-select";
import { DomainStatus } from "@/components/domain-status";

export const metadata: Metadata = {
  title: "服务状态 - EndlessPixel Minecraft 服务器",
  description:
    "实时查看 EndlessPixel Minecraft 服务器及各项服务的运行状态、性能监控与技术支持入口。",
  keywords: ["服务器状态", "Minecraft状态", "EndlessPixel", "服务监控", "在线状态"],
  alternates: {
    canonical: "https://www.endlesspixel.cn/status/",
  },
  openGraph: {
    title: "服务状态 | EndlessPixel Minecraft 服务器",
    description: "实时查看 EndlessPixel 服务器及各项服务的运行状态。",
    url: "https://www.endlesspixel.cn/status/",
    type: "website",
    images: [{ url: "/banner.jpg", width: 1200, height: 630, alt: "EndlessPixel 服务状态" }],
  },
};

/**
 * 状态页的自动有效期。
 *
 * 探测数据本身是**每小时**采集一次，历史部分 5 分钟内不会变；
 * 只有「当前状态」那几行会稍微旧一点。想要立刻看最新结果，用页面上的刷新按钮，
 * 不必为了这一个数字把整页压到 30 秒重算一遍（那会让每个访客都触发一轮上游探测）。
 */
export const revalidate = 300;

const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";
const SECTION_TITLE = "mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl";

/** 状态 → 展示用的颜色与文案 */
const STATE_META: Record<ServiceState, { label: string; dot: string; text: string }> = {
  ok: { label: "运行正常", dot: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400" },
  degraded: { label: "响应异常", dot: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" },
  down: { label: "不可用", dot: "bg-red-500", text: "text-red-600 dark:text-red-400" },
};

/** 每个服务配一个图标（按 key 取，探测层不关心展示） */
const SERVICE_ICONS: Record<string, React.ElementType> = {
  web: Globe,
  mc: Server,
  openrouter: Bot,
  huancheng: Bot,
  monitor: Activity,
};

const ServiceRow: React.FC<{
  service: ServiceProbe;
  history?: ServiceHistory;
  records?: CheckRecord[];
  sinceMs?: number;
  nowMs?: number;
}> = React.memo(({ service, history, records, sinceMs, nowMs }) => {
  const Icon = SERVICE_ICONS[service.key] ?? Activity;
  const meta = STATE_META[service.state];

  return (
    <li className="py-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary">
            <Icon className="h-4.5 w-4.5 text-foreground/70" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">{service.name}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{service.description}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden="true" />
            <span className={meta.text}>{meta.label}</span>
          </span>
          {service.latencyMs !== null && service.latencyMs > 0 && (
            <span className="font-mono text-muted-foreground">{service.latencyMs} ms</span>
          )}
          <Link
            href={service.href}
            target={service.external ? "_blank" : undefined}
            rel={service.external ? "noopener noreferrer" : undefined}
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
          >
            详情 <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className="mt-3 space-y-2 sm:pl-12">
        <p className="truncate text-xs text-muted-foreground" title={service.detail}>
          {service.detail}
        </p>
        {history && (
          <div className="flex items-center gap-3">
            <div className="w-full max-w-[22rem]">
              <UptimeStrip
                serviceKey={service.key}
                records={records ?? []}
                sinceMs={sinceMs ?? 0}
                nowMs={nowMs ?? 0}
              />
            </div>
            <span className="shrink-0 font-mono text-xs text-foreground">
              {formatRatio(history.month.ratio)}
            </span>
          </div>
        )}
      </div>
    </li>
  );
});

/** 顶部总体结论：一眼看出「现在到底有没有事」 */
const OverallBanner: React.FC<{ services: ServiceProbe[] }> = ({ services }) => {
  const down = services.filter((s) => s.state === "down").length;
  const degraded = services.filter((s) => s.state === "degraded").length;

  const tone =
    down > 0
      ? {
          icon: AlertTriangle,
          text: "text-red-600 dark:text-red-400",
          title: `${down} 项服务不可用`,
        }
      : degraded > 0
        ? {
            icon: AlertTriangle,
            text: "text-amber-600 dark:text-amber-400",
            title: `${degraded} 项服务响应异常`,
          }
        : {
            icon: CheckCircle2,
            text: "text-emerald-600 dark:text-emerald-400",
            title: "所有服务运行正常",
          };

  const Icon = tone.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${tone.text}`}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {tone.title}
    </span>
  );
};

export default async function StatusIndexPage() {
  const [services, history] = await Promise.all([probeAllServices(), fetchStatusHistory()]);
  const nowMs = Date.now();

  return (
    <div className="min-h-screen bg-background">
      <main className="py-12 md:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <header className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-foreground/10 pb-6">
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              服务状态
            </h1>
            <div className="flex flex-wrap items-center gap-4">
              <OverallBanner services={services} />
              <StatusRefreshButton />
              <StatusTzSelect />
            </div>
          </header>

          {/* -------------- 01 核心服务 -------------- */}
          <section className="mb-16">
            <p className={SECTION_LABEL}>01 / Services</p>
            <h2 className={SECTION_TITLE}>核心服务</h2>
            <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
              {services.map((service) => (
                <ServiceRow
                  key={service.key}
                  service={service}
                  history={history?.services[service.key]}
                  records={history?.records}
                  sinceMs={history?.sinceMs}
                  nowMs={nowMs}
                />
              ))}
            </ul>
          </section>

          {/* -------------- 02 域名状态 -------------- */}
          <section className="mb-16">
            <p className={SECTION_LABEL}>02 / Domains</p>
            <h2 className={SECTION_TITLE}>域名状态</h2>
            <DomainStatus />
          </section>

          {/* -------------- 03 反馈 -------------- */}
          <section className="flex flex-wrap items-center justify-between gap-4 border-t border-foreground/10 pt-6">
            <h2 className="text-sm font-semibold text-foreground">遇到问题？</h2>
            <div className="flex flex-wrap items-center gap-5 text-xs">
              <Link
                href="https://github.com/EndlessPixel/server/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
              >
                提交 Issue <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="https://qm.qq.com/q/sFrax2Ilxe"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
              >
                加入 QQ 群 <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
