"use client";

import { useEffect, useState, memo, type HTMLAttributes } from "react";
import {
  Clock,
  Server,
  CalendarClock,
  Star,
  GitFork,
  ExternalLink,
  Signal,
  Users,
  MessageCircle,
  Package,
  Tag,
  Download,
  ShieldCheck,
  HelpCircle,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { RunningDuration } from "@/components/running-duration";
import { Skeleton } from "@/components/ui/skeleton";
import { DEFAULT_MIRRORS, type MirrorConfig } from "@/lib/mirrors";
import { buildZuluQuery, type ZuluPackage } from "@/lib/java-zulu";

/** 卡片语言：由模型在 <widget lang="..."> 中指定，默认 zh-CN 保持向后兼容 */
export type WidgetLang = "zh-CN" | "en-US";

export function resolveWidgetLang(raw?: string): WidgetLang {
  const value = (raw || "").trim().toLowerCase();
  return value === "en" || value === "en-us" ? "en-US" : "zh-CN";
}

const WIDGET_I18N = {
  "zh-CN": {
    clockTitle: "当前时间",
    beijingTime: "(北京时间 CST)",
    serverStatus: "服务器状态",
    online: "在线",
    offline: "离线",
    onlinePlayers: "在线",
    versionLabel: "版本",
    latencyLabel: "延迟",
    serverUptime: "服务器已运行",
    since: "（自 {date}）",
    zuluDownloadTitle: "Zulu JDK 下载",
    download: "下载",
    downloadFailed: "下载信息获取失败",
    downloadFailedWithReason: "下载信息获取失败（{reason}）",
    noZuluPackage: "未找到对应的 Zulu JDK 安装包",
    networkError: "网络错误",
    retry: "重试",
    visitAzul: "前往 Azul 官网",
    clarifyTitle: "请补充说明",
    answerPlaceholder: "输入你的回答...",
    send: "发送",
    githubRepo: "GitHub 仓库",
    missingRepo: "缺少仓库名（应为 owner/repo）",
    repoFetchFailed: "获取仓库信息失败",
    loadFailed: "加载失败",
    archived: "已归档",
    viewOnGithub: "在 GitHub 查看",
    networkLatency: "网络延迟",
    latencyFetchFailed: "获取延迟失败",
    qualityExcellent: "极佳",
    qualityGood: "良好",
    qualityFair: "一般",
    qualityHigh: "偏高",
    networkQuality: "网络{label}",
    reachable: "可达",
    unreachable: "不可达",
    officialQqGroup: "官方 QQ 群",
    groupFetchFailed: "获取群信息失败",
    groupId: "群号",
    members: "人",
    joinGroup: "申请加入",
    copied: "已复制",
    copyGroupId: "复制群号",
    officialModpack: "官方整合包",
    modpackFetchFailed: "获取整合包失败",
    availableMcVersions: "可用 MC 版本：",
    latest: "最新版",
    realBranch: "Real 分支",
    legacyFormat: "旧版 1.x 格式",
    releasedOn: "发布于",
    prerelease: "预发布",
    goToDownload: "前往下载",
    releaseNotes: "更新说明",
    mirrorDownloads: "镜像加速下载",
    recommended: "荐",
    officialDiscord: "官方 Discord",
    discordFetchFailed: "获取服务器信息失败",
    discordMembers: "成员",
    discordOnline: "在线",
    joinServer: "加入服务器",
    stickerLabel: "表情包",
    stickerError: "表情包加载失败",
  },
  "en-US": {
    clockTitle: "Current time",
    beijingTime: "(Beijing Time, CST)",
    serverStatus: "Server status",
    online: "Online",
    offline: "Offline",
    onlinePlayers: "Players",
    versionLabel: "Version",
    latencyLabel: "Ping",
    serverUptime: "Server uptime",
    since: "(since {date})",
    zuluDownloadTitle: "Zulu JDK Download",
    download: "Download",
    downloadFailed: "Failed to fetch download info",
    downloadFailedWithReason: "Failed to fetch download info ({reason})",
    noZuluPackage: "No matching Zulu JDK package found",
    networkError: "Network error",
    retry: "Retry",
    visitAzul: "Visit Azul",
    clarifyTitle: "Please clarify",
    answerPlaceholder: "Type your answer...",
    send: "Send",
    githubRepo: "GitHub repository",
    missingRepo: "Missing repository name (expected owner/repo)",
    repoFetchFailed: "Failed to fetch repository info",
    loadFailed: "Failed to load",
    archived: "Archived",
    viewOnGithub: "View on GitHub",
    networkLatency: "Network latency",
    latencyFetchFailed: "Failed to get latency",
    qualityExcellent: "Excellent",
    qualityGood: "Good",
    qualityFair: "Fair",
    qualityHigh: "High",
    networkQuality: "Latency: {label}",
    reachable: "Reachable",
    unreachable: "Unreachable",
    officialQqGroup: "Official QQ Group",
    groupFetchFailed: "Failed to fetch group info",
    groupId: "Group ID",
    members: "members",
    joinGroup: "Join group",
    copied: "Copied",
    copyGroupId: "Copy group ID",
    officialModpack: "Official Modpack",
    modpackFetchFailed: "Failed to fetch modpack",
    availableMcVersions: "Available MC versions: ",
    latest: "Latest",
    realBranch: "Real branch",
    legacyFormat: "Legacy 1.x format",
    releasedOn: "Released",
    prerelease: "Pre-release",
    goToDownload: "Go to download",
    releaseNotes: "Release notes",
    mirrorDownloads: "Mirror downloads",
    recommended: "Rec",
    officialDiscord: "Official Discord",
    discordFetchFailed: "Failed to fetch server info",
    discordMembers: "members",
    discordOnline: "online",
    joinServer: "Join server",
    stickerLabel: "Sticker",
    stickerError: "Sticker failed to load",
  },
} as const satisfies Record<WidgetLang, Record<string, string>>;

/**
 * 轻量请求缓存：同一 URL 在 TTL 内只真正请求一次。
 * 卡片组件（ping / github / qq 等）在父组件频繁 re-render 或重挂载时
 * 会反复触发 useEffect，加缓存可避免重复打后端、浪费接口额度。
 */
const FETCH_CACHE_TTL = 60_000;
/** 上游接口字段随版本变化，取值处再自行窄化，这里统一用宽松结构承接 */
type LooseJson = Record<string, any>;
const _fetchCache = new Map<string, { expires: number; ok: boolean; json: LooseJson }>();
async function fetchCached(url: string): Promise<{ ok: boolean; json: LooseJson }> {
  const now = Date.now();
  const hit = _fetchCache.get(url);
  if (hit && hit.expires > now) {
    return { ok: hit.ok, json: hit.json };
  }
  const res = await fetch(url);
  const json = await res.json().catch(() => ({}));
  _fetchCache.set(url, { expires: now + FETCH_CACHE_TTL, ok: res.ok, json });
  return { ok: res.ok, json };
}

/**
 * EPBot 富文本卡片组件。
 * 模型在回复中以独立的 HTML 标签 <widget name="xxx" attr="yyy" /> 输出，
 * 必须独占一行（前后换行），不嵌入普通句子。
 * 前端用 react-markdown + rehype-raw 直接把 <widget> 标签渲染成卡片，
 * 原始标签不显示在正文里，也不再使用脆弱的占位符机制。
 */

export type WidgetDescriptor = {
  name: string;
  attrs: Record<string, string>;
};

/**
 * 供 react-markdown 的 components.widget 使用：把原始 <widget> HTML 标签
 * 的属性直接映射成 WidgetDescriptor 并渲染为对应卡片。
 * HTML 属性经 rehype-raw 传递后保留原始小写名称（name/host/repo/...）。
 */
export const WidgetTag = memo(function WidgetTag(
  props: HTMLAttributes<HTMLElement> & {
    onClarification?: (payload: string) => void;
    widgetDisabled?: boolean;
  },
) {
  const attrs: Record<string, string> = {};
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === "string" && k !== "node" && k !== "children" && k !== "ref") {
      attrs[k] = v;
    }
  }
  return (
    <div data-widget-card lang={resolveWidgetLang(attrs.lang)}>
      <WidgetBlock
        widget={{ name: attrs.name ?? "", attrs }}
        onClarification={props.onClarification}
        widgetDisabled={props.widgetDisabled}
      />
    </div>
  );
});

function WidgetShell({
  icon,
  title,
  children,
  accent,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  accent?: string;
}) {
  return (
    <div
      className={cn(
        "my-2 rounded-xl border border-foreground/10 bg-secondary/30 p-3",
        "flex items-start gap-3",
      )}
    >
      <div
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
        style={accent ? { color: accent } : undefined}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium text-muted-foreground">{title}</div>
        <div className="mt-1 text-sm text-foreground">{children}</div>
      </div>
    </div>
  );
}

/** 当前时间卡片：纯前端实时走，不依赖 API */
function ClockWidget({ lang }: { lang: WidgetLang }) {
  const t = WIDGET_I18N[lang];
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const fmt = (d: Date) =>
    d.toLocaleString(lang, {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      weekday: "short",
    });
  return (
    <WidgetShell icon={<Clock className="h-4 w-4" />} title={t.clockTitle}>
      {now ? fmt(now) : <Skeleton className="inline-block h-4 w-16 align-middle" />}
      <span className="ml-1 text-xs text-muted-foreground">{t.beijingTime}</span>
    </WidgetShell>
  );
}

type McStatus = {
  online?: boolean;
  players?: { online?: number; max?: number };
  version?: string | { name?: string };
  motd?: { raw?: string[] } | string;
};

/** 服务器状态卡片：调 /api/ping/epmc 与 /api/mcserver/epmc */
function ServerStatusWidget({ host, lang }: { host: string; lang: WidgetLang }) {
  const t = WIDGET_I18N[lang];
  const [state, setState] = useState<"loading" | "ok" | "err">("loading");
  const [data, setData] = useState<McStatus | null>(null);
  const [ping, setPing] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [mc, pg] = await Promise.all([
          fetch("/api/mcserver/epmc").then((r) => r.json()),
          fetch("/api/ping/epmc").then((r) => r.json()),
        ]);
        if (!alive) return;
        const pingStatus = pg?.data?.status ?? pg?.status;
        const online: boolean = typeof mc?.online === "boolean" ? mc.online : pingStatus === "up";
        const players = mc?.players ?? {};
        const version: string =
          typeof mc?.version === "object"
            ? (mc?.version?.name ?? "—")
            : ((mc?.version as string) ?? "—");
        setData({
          online,
          players,
          version,
          motd: mc?.motd,
        });
        setPing(
          typeof pg?.data?.ping === "number"
            ? pg.data.ping
            : typeof pg?.ping === "number"
              ? pg.ping
              : null,
        );
        setState("ok");
      } catch {
        if (alive) setState("err");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (state === "loading")
    return (
      <WidgetShell icon={<Server className="h-4 w-4" />} title={`${t.serverStatus} · ${host}`}>
        <Skeleton className="h-4 w-32" />
      </WidgetShell>
    );

  const online = data?.online;
  const players = data?.players?.online ?? 0;
  const max = data?.players?.max ?? "—";
  const version = data?.version ?? "—";

  return (
    <WidgetShell icon={<Server className="h-4 w-4" />} title={`${t.serverStatus} · ${host}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span
          className={cn(
            "inline-flex items-center gap-1 font-medium",
            online ? "text-green-500" : "text-destructive",
          )}
        >
          <span
            className={cn("h-2 w-2 rounded-full", online ? "bg-green-500" : "bg-destructive")}
          />
          {online ? t.online : t.offline}
        </span>
        <span>
          {t.onlinePlayers} {String(players)}/{String(max)}
        </span>
        <span className="text-muted-foreground">
          {t.versionLabel} {String(version)}
        </span>
        {ping !== null && (
          <span className="text-muted-foreground">
            {t.latencyLabel} {ping}ms
          </span>
        )}
      </div>
    </WidgetShell>
  );
}

/** 服务器创立时长卡片：直接复用项目现成的 RunningDuration 组件 */
function ServerUptimeWidget({ founded, lang }: { founded?: string; lang: WidgetLang }) {
  const t = WIDGET_I18N[lang];
  let startDate: Date | undefined;
  if (founded) {
    const d = new Date(founded);
    if (!Number.isNaN(d.getTime())) startDate = d;
  }
  return (
    <WidgetShell icon={<CalendarClock className="h-4 w-4" />} title={t.serverUptime}>
      <RunningDuration size="md" showIcon startDate={startDate} lang={lang} />
      {startDate && (
        <span className="ml-1 text-xs text-muted-foreground">
          {t.since.replace(
            "{date}",
            startDate.toLocaleDateString(lang, { timeZone: "Asia/Shanghai" }),
          )}
        </span>
      )}
    </WidgetShell>
  );
}

/** Zulu JDK 下载卡片：经本站 /api/java/zulu 查询 Azul 官方元数据，定位具体安装包 */
function JavaDownloadWidget({
  os,
  version,
  arch,
  pkg: preferredPkg,
  lang,
}: {
  os: string;
  version: string;
  arch: string;
  pkg?: string;
  lang: WidgetLang;
}) {
  const t = WIDGET_I18N[lang];
  const [pkg, setPkg] = useState<ZuluPackage | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "empty" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [fallbackUrl, setFallbackUrl] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const query = buildZuluQuery({ os, version, arch, pkg: preferredPkg });
  const proxyUrl = `/api/java/zulu?${new URLSearchParams({
    os,
    version,
    arch,
    ...(preferredPkg ? { pkg: preferredPkg } : {}),
  })}`;
  const label = query.label;

  useEffect(() => {
    let alive = true;
    setState("loading");
    setPkg(null);
    setErrorMsg("");

    fetchCached(`${proxyUrl}&_r=${reloadKey}`)
      .then(({ ok, json }) => {
        if (!alive) return;
        if (!ok || json?.ok === false) {
          setState("error");
          setErrorMsg(typeof json?.error === "string" ? json.error : t.downloadFailed);
        } else if (json?.pkg?.download_url) {
          setPkg(json.pkg as ZuluPackage);
          setFallbackUrl(typeof json.fallbackUrl === "string" ? json.fallbackUrl : "");
          setState("ok");
        } else {
          setFallbackUrl(typeof json?.fallbackUrl === "string" ? json.fallbackUrl : "");
          setState("empty");
        }
      })
      .catch(() => {
        if (alive) {
          setState("error");
          setErrorMsg(t.networkError);
        }
      });

    return () => {
      alive = false;
    };
  }, [proxyUrl, reloadKey, t.downloadFailed, t.networkError]);

  return (
    <WidgetShell
      icon={<Download className="h-4 w-4" />}
      title={`${t.zuluDownloadTitle} · ${label}`}
    >
      {state === "loading" ? (
        <div className="space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
      ) : pkg?.download_url ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-mono text-xs text-foreground" title={pkg.name}>
              {pkg.name}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {(pkg.java_version ?? []).join(".")}
              {pkg.size ? ` · ${formatSize(pkg.size)}` : ""}
              {pkg.archive_type ? ` · ${pkg.archive_type}` : ""}
            </div>
          </div>
          <a
            href={pkg.download_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background"
          >
            {t.download} <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>
            {state === "error"
              ? t.downloadFailedWithReason.replace("{reason}", errorMsg)
              : t.noZuluPackage}
          </span>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="text-foreground/80 underline-offset-2 hover:underline"
          >
            {t.retry}
          </button>
          {fallbackUrl && (
            <a
              href={fallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-foreground/80 underline-offset-2 hover:underline"
            >
              {t.visitAzul} <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}
    </WidgetShell>
  );
}

/** 无法理解用户问题时输出的追问卡片：回答以 JSON 提交并续接原对话 */
function AskWidget({
  options,
  onSubmit,
  lang,
  disabled = false,
}: {
  options?: string;
  onSubmit?: (payload: string) => void;
  lang: WidgetLang;
  disabled?: boolean;
}) {
  const t = WIDGET_I18N[lang];
  const [answer, setAnswer] = useState("");
  const choices = (options ?? "")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);

  const submit = (value: string) => {
    const text = value.trim();
    if (!text || !onSubmit || disabled) return;
    onSubmit(JSON.stringify({ type: "clarification", answer: text }));
    setAnswer("");
  };

  return (
    <div
      className={cn(
        "my-2 rounded-xl border border-primary/30 bg-secondary/30 p-3",
        disabled && "opacity-60",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <HelpCircle className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-muted-foreground">{t.clarifyTitle}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {choices.map((choice) => (
              <button
                key={choice}
                type="button"
                disabled={disabled}
                onClick={() => submit(choice)}
                className="rounded-lg border border-foreground/10 bg-card px-2.5 py-1 text-xs text-foreground transition-colors hover:border-primary/50 disabled:cursor-not-allowed"
              >
                {choice}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="text"
              value={answer}
              disabled={disabled}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) submit(answer);
              }}
              placeholder={t.answerPlaceholder}
              className="h-9 min-w-0 flex-1 rounded-lg border border-foreground/10 bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary/40 focus:outline-none disabled:cursor-not-allowed"
            />
            <button
              type="button"
              onClick={() => submit(answer)}
              disabled={disabled || !answer.trim()}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-foreground px-3 text-xs font-medium text-background disabled:opacity-40"
            >
              {t.send} <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 表情包卡片：AI 自行按情绪输出 id，前端经 /api/stickers/{id} 加载 AxoStickers 动图 */
const STICKER_ID_RE = /^\d{1,3}$/;
function StickerWidget({ id, lang }: { id?: string; lang: WidgetLang }) {
  const t = WIDGET_I18N[lang];
  const stickerId = (id ?? "").trim();
  const [state, setState] = useState<"loading" | "ok" | "err">("loading");
  const [retryKey, setRetryKey] = useState(0);
  const src = `/api/stickers/${stickerId}${retryKey ? `?_r=${retryKey}` : ""}`;

  useEffect(() => {
    setState("loading");
  }, [stickerId, retryKey]);

  if (!STICKER_ID_RE.test(stickerId)) return null;

  return (
    <div className="my-1 inline-flex h-36 w-36 items-center justify-center">
      {state === "err" ? (
        <button
          type="button"
          onClick={() => setRetryKey((k) => k + 1)}
          className="grid h-full w-full place-items-center text-center text-xs text-muted-foreground hover:text-foreground"
        >
          {t.stickerError} · {t.retry}
        </button>
      ) : (
        <div className="relative h-full w-full">
          {state === "loading" && (
            <div className="absolute inset-0 grid place-items-center">
              <Skeleton className="h-full w-full rounded-xl" />
            </div>
          )}
          <img
            src={src}
            alt={t.stickerLabel}
            style={{ margin: 0 }}
            onLoad={() => setState("ok")}
            onError={() => setState("err")}
            className={cn("h-full w-full object-contain", state === "loading" && "opacity-0")}
          />
        </div>
      )}
    </div>
  );
}

/** 根据 widget 描述渲染对应卡片 */
export function WidgetBlock({
  widget,
  onClarification,
  widgetDisabled = false,
}: {
  widget: WidgetDescriptor;
  onClarification?: (payload: string) => void;
  widgetDisabled?: boolean;
}) {
  const lang = resolveWidgetLang(widget.attrs.lang);
  switch (widget.name) {
    case "clock":
      return <ClockWidget lang={lang} />;
    case "server_status":
      return <ServerStatusWidget host={widget.attrs.host || "mc.endlesspixel.cn"} lang={lang} />;
    case "server_uptime":
      return <ServerUptimeWidget founded={widget.attrs.founded || widget.attrs.date} lang={lang} />;
    case "github_repo":
      return <GithubRepoWidget repo={widget.attrs.repo || ""} lang={lang} />;
    case "server_ping":
      return <ServerPingWidget host={widget.attrs.host || "mc.endlesspixel.cn"} lang={lang} />;
    case "qq_group":
      return <QQGroupWidget number={widget.attrs.number || "870594910"} lang={lang} />;
    case "modpack_latest":
      return (
        <ModpackLatestWidget
          repo={widget.attrs.repo || "EndlessPixel/EndlessPixel-Modpack"}
          version={widget.attrs.version}
          branch={widget.attrs.branch}
          lang={lang}
        />
      );
    case "discord":
      return <DiscordWidget lang={lang} />;
    case "java_download":
      return (
        <JavaDownloadWidget
          os={widget.attrs.os || "windows"}
          version={widget.attrs.version || "21"}
          arch={widget.attrs.arch || "x64"}
          pkg={widget.attrs.package}
          lang={lang}
        />
      );
    case "ask":
      return (
        <AskWidget
          options={widget.attrs.options}
          onSubmit={onClarification}
          lang={lang}
          disabled={widgetDisabled}
        />
      );
    case "sticker":
      return <StickerWidget id={widget.attrs.id} lang={lang} />;
    default:
      return null;
  }
}

type GithubRepoData = {
  full_name: string;
  owner?: string;
  owner_avatar?: string;
  description?: string | null;
  html_url?: string;
  homepage?: string | null;
  language?: string | null;
  stargazers_count?: number;
  forks_count?: number;
  watchers_count?: number;
  open_issues_count?: number;
  license?: string | null;
  topics?: string[];
  archived?: boolean;
  updated_at?: string;
};

/** GitHub 仓库卡片：前端只给 owner/repo，服务端预取 star 等元数据 */
function GithubRepoWidget({ repo, lang }: { repo: string; lang: WidgetLang }) {
  const t = WIDGET_I18N[lang];
  const [state, setState] = useState<"loading" | "ok" | "err">("loading");
  const [data, setData] = useState<GithubRepoData | null>(null);
  const [errMsg, setErrMsg] = useState<string>("");

  useEffect(() => {
    if (!repo) {
      setState("err");
      setErrMsg(t.missingRepo);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const { ok, json } = await fetchCached(`/api/github/repo?repo=${encodeURIComponent(repo)}`);
        if (!alive) return;
        if (!ok) {
          setState("err");
          setErrMsg(json?.error || t.repoFetchFailed);
          return;
        }
        setData(json as GithubRepoData);
        setState("ok");
      } catch {
        if (alive) {
          setState("err");
          setErrMsg(t.networkError);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [repo, t.missingRepo, t.repoFetchFailed, t.networkError]);

  const title = data?.full_name || repo || t.githubRepo;

  if (state === "loading") {
    return (
      <WidgetShell icon={<Star className="h-4 w-4" />} title={title}>
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </WidgetShell>
    );
  }

  if (state === "err") {
    return (
      <WidgetShell icon={<Star className="h-4 w-4" />} title={title}>
        <span className="text-destructive">{errMsg || t.loadFailed}</span>
      </WidgetShell>
    );
  }

  const d = data!;
  return (
    <a
      href={d.html_url || `https://github.com/${repo}`}
      target="_blank"
      rel="noopener noreferrer"
      className="block transition-opacity hover:opacity-80"
    >
      <WidgetShell
        icon={
          d.owner_avatar ? (
            // 用 img 渲染头像，lucide 无 GitHub 图标
            <img src={d.owner_avatar} alt={d.owner || ""} className="h-4 w-4 rounded-full" />
          ) : (
            <Star className="h-4 w-4" />
          )
        }
        title={title}
      >
        {d.description && <div className="mb-1.5 text-sm text-foreground/90">{d.description}</div>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {d.language && (
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-primary/70" />
              {d.language}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5" />
            {d.stargazers_count?.toLocaleString(lang) ?? 0}
          </span>
          <span className="inline-flex items-center gap-1">
            <GitFork className="h-3.5 w-3.5" />
            {d.forks_count?.toLocaleString(lang) ?? 0}
          </span>
          {d.license && <span>{d.license}</span>}
          {d.archived && <span className="text-amber-500">{t.archived}</span>}
          <span className="inline-flex items-center gap-0.5 text-primary">
            {t.viewOnGithub}
            <ExternalLink className="h-3 w-3" />
          </span>
        </div>
      </WidgetShell>
    </a>
  );
}

/** 服务器延迟卡片：调 /api/ping/epmc 获取延迟 */
function ServerPingWidget({ host, lang }: { host?: string; lang: WidgetLang }) {
  const t = WIDGET_I18N[lang];
  const [state, setState] = useState<"loading" | "ok" | "err">("loading");
  const [ping, setPing] = useState<number | null>(null);
  const [status, setStatus] = useState<string>("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { json } = await fetchCached("/api/ping/epmc");
        if (!alive) return;
        const s = json?.data?.status ?? json?.status ?? (json?.ping != null ? "up" : "");
        const p =
          typeof json?.data?.ping === "number"
            ? json.data.ping
            : typeof json?.ping === "number"
              ? json.ping
              : typeof json?.avg === "number"
                ? json.avg
                : null;
        if (p == null && !s) {
          setState("err");
          return;
        }
        setStatus(s);
        setPing(typeof p === "number" ? Math.round(p) : p);
        setState("ok");
      } catch {
        if (alive) setState("err");
      }
    })();
    return () => {
      alive = false;
    };
  }, [host]);

  if (state === "loading")
    return (
      <WidgetShell icon={<Signal className="h-4 w-4" />} title={`${t.networkLatency} · ${host}`}>
        <Skeleton className="h-4 w-24" />
      </WidgetShell>
    );

  if (state === "err")
    return (
      <WidgetShell icon={<Signal className="h-4 w-4" />} title={`${t.networkLatency} · ${host}`}>
        <span className="text-destructive">{t.latencyFetchFailed}</span>
      </WidgetShell>
    );

  const up = status === "up" || status === "online" || ping !== null;
  const quality =
    ping === null
      ? null
      : ping < 50
        ? { label: t.qualityExcellent, color: "text-green-500" }
        : ping < 120
          ? { label: t.qualityGood, color: "text-emerald-500" }
          : ping < 250
            ? { label: t.qualityFair, color: "text-amber-500" }
            : { label: t.qualityHigh, color: "text-destructive" };

  return (
    <WidgetShell icon={<Signal className="h-4 w-4" />} title={`${t.networkLatency} · ${host}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span
          className={cn(
            "inline-flex items-center gap-1 font-medium",
            up ? "text-green-500" : "text-destructive",
          )}
        >
          <span className={cn("h-2 w-2 rounded-full", up ? "bg-green-500" : "bg-destructive")} />
          {up ? t.reachable : t.unreachable}
        </span>
        {ping !== null && <span className="text-muted-foreground">{Math.round(ping)}ms</span>}
        {quality && (
          <span className={quality.color}>
            {t.networkQuality.replace("{label}", quality.label)}
          </span>
        )}
      </div>
    </WidgetShell>
  );
}

type QQGroupData = {
  group_id?: string;
  group_name?: string;
  avatar_url?: string;
  description?: string;
  join_url?: string;
  member_count?: number;
  max_member_count?: number;
  tag?: string;
};

/** QQ 群卡片：调 /api/qq/groupinfo 拉取官方群信息 */
function QQGroupWidget({ number, lang }: { number: string; lang: WidgetLang }) {
  const t = WIDGET_I18N[lang];
  const [state, setState] = useState<"loading" | "ok" | "err">("loading");
  const [data, setData] = useState<QQGroupData | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { json } = await fetchCached("/api/qq/groupinfo");
        if (!alive) return;
        if (!json?.group_id && !json?.group_name) {
          setState("err");
          return;
        }
        setData(json);
        setState("ok");
      } catch {
        if (alive) setState("err");
      }
    })();
    return () => {
      alive = false;
    };
  }, [number]);

  const copy = async () => {
    const id = data?.group_id || number;
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const title = data?.group_name || `${t.officialQqGroup} ${data?.group_id || number}`;
  const joinUrl = data?.join_url || `https://qm.qq.com/q/${data?.group_id || number}`;

  if (state === "loading")
    return (
      <WidgetShell icon={<MessageCircle className="h-4 w-4" />} title={t.officialQqGroup}>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      </WidgetShell>
    );

  if (state === "err")
    return (
      <WidgetShell icon={<MessageCircle className="h-4 w-4" />} title={t.officialQqGroup}>
        <span className="text-destructive">{t.groupFetchFailed}</span>
      </WidgetShell>
    );

  const d = data!;
  return (
    <WidgetShell
      icon={
        d.avatar_url ? (
          <img src={d.avatar_url} alt={d.group_name || ""} className="h-4 w-4 rounded" />
        ) : (
          <MessageCircle className="h-4 w-4" />
        )
      }
      title={title}
    >
      {d.description && <div className="mb-1.5 text-sm text-foreground/90">{d.description}</div>}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {d.group_id && (
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {t.groupId} {d.group_id}
          </span>
        )}
        {typeof d.member_count === "number" && (
          <span>
            {d.member_count.toLocaleString(lang)}
            {typeof d.max_member_count === "number"
              ? ` / ${d.max_member_count.toLocaleString(lang)}`
              : ""}{" "}
            {t.members}
          </span>
        )}
        {d.tag && <span>{d.tag}</span>}
        <a
          href={joinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 text-primary hover:underline"
        >
          {t.joinGroup}
          <ExternalLink className="h-3 w-3" />
        </a>
        <button type="button" onClick={copy} className="transition-colors hover:text-foreground">
          {copied ? t.copied : t.copyGroupId}
        </button>
      </div>
    </WidgetShell>
  );
}

type ReleaseData = {
  tag_name?: string;
  name?: string;
  html_url?: string;
  published_at?: string | null;
  prerelease?: boolean;
  body?: string;
  branch?: string;
  format?: string;
  assets?: { name: string; url: string; size: number }[];
};

function formatSize(bytes?: number) {
  if (typeof bytes !== "number" || bytes <= 0) return "";
  const mb = bytes / 1024 / 1024;
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(0)} MB`;
}

function formatDate(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** 官方整合包卡片：支持两套版本格式（26.x / 1.x）+ main/Real 分支，不传参数时取最新版 */
function ModpackLatestWidget({
  repo,
  version,
  branch,
  lang,
}: {
  repo: string;
  version?: string;
  branch?: string;
  lang: WidgetLang;
}) {
  const t = WIDGET_I18N[lang];
  const [state, setState] = useState<"loading" | "ok" | "err">("loading");
  const [data, setData] = useState<ReleaseData | null>(null);
  const [errMsg, setErrMsg] = useState("");
  const [versions, setVersions] = useState<string[]>([]);
  const cleanVersion = version?.trim() || "";
  const cleanBranch = branch?.trim().toLowerCase() === "real" ? "real" : undefined;
  const apiUrl = `/api/github/release?${new URLSearchParams({
    repo,
    ...(cleanVersion ? { version: cleanVersion } : {}),
    ...(cleanBranch ? { branch: cleanBranch } : {}),
  })}`;

  useEffect(() => {
    let alive = true;
    setState("loading");
    setErrMsg("");
    setVersions([]);
    (async () => {
      try {
        const { json } = await fetchCached(apiUrl);
        if (!alive) return;
        if (!json?.tag_name) {
          setErrMsg(typeof json?.error === "string" ? json.error : t.modpackFetchFailed);
          if (Array.isArray(json?.versions)) setVersions(json.versions as string[]);
          setState("err");
          return;
        }
        setData(json);
        setState("ok");
      } catch {
        if (alive) {
          setErrMsg(t.networkError);
          setState("err");
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [apiUrl, t.modpackFetchFailed, t.networkError]);

  if (state === "loading")
    return (
      <WidgetShell icon={<Package className="h-4 w-4" />} title={t.officialModpack}>
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-40" />
        </div>
      </WidgetShell>
    );

  if (state === "err")
    return (
      <WidgetShell icon={<Package className="h-4 w-4" />} title={t.officialModpack}>
        <div className="text-xs text-destructive">
          {errMsg || t.modpackFetchFailed}
          {versions.length > 0 && (
            <div className="mt-1 font-normal text-muted-foreground">
              {t.availableMcVersions}
              {versions.slice(0, 12).join(lang === "en-US" ? ", " : "、")}
            </div>
          )}
        </div>
      </WidgetShell>
    );

  const d = data!;
  const download =
    d.assets && d.assets.length > 0 ? d.assets[0] : { name: "", url: d.html_url || "", size: 0 };

  return (
    <WidgetShell
      icon={<Package className="h-4 w-4" />}
      title={`${t.officialModpack} · ${d.name || d.tag_name}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1 font-medium text-primary">
          <Tag className="h-3.5 w-3.5" />
          {cleanVersion ? `${cleanVersion} · ` : `${t.latest} `}
          {d.tag_name}
        </span>
        {d.branch === "real" && (
          <span className="text-xs text-muted-foreground">{t.realBranch}</span>
        )}
        {d.format === "legacy" && (
          <span className="text-xs text-muted-foreground">{t.legacyFormat}</span>
        )}
        {d.published_at && (
          <span className="text-muted-foreground">
            {t.releasedOn} {formatDate(d.published_at)}
          </span>
        )}
        {d.prerelease && <span className="text-amber-500">{t.prerelease}</span>}
      </div>
      {download.url && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <a
            href={download.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            <Download className="h-3.5 w-3.5" />
            {download.name || t.goToDownload}
            {formatSize(download.size) && (
              <span className="opacity-70">
                {lang === "zh-CN"
                  ? `（${formatSize(download.size)}）`
                  : ` (${formatSize(download.size)})`}
              </span>
            )}
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={d.html_url || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-muted-foreground hover:text-foreground"
          >
            {t.releaseNotes}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
      {download.url && (
        <div className="mt-1.5 border-t border-border/60 pt-1.5">
          <div className="mb-1 text-xs text-muted-foreground">{t.mirrorDownloads}</div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {DEFAULT_MIRRORS.slice(0, 3).map((m: MirrorConfig) => (
              <a
                key={m.tag}
                href={`${m.url}${download.url}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-primary hover:underline"
                title={lang === "zh-CN" ? m.tip : undefined}
              >
                {m.tag}
                {m.recommended && (
                  <span className="text-[10px] text-emerald-500">{t.recommended}</span>
                )}
              </a>
            ))}
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

type DiscordData = {
  name?: string | null;
  icon?: string | null;
  description?: string | null;
  memberCount?: number;
  presenceCount?: number;
  verificationLevel?: { value?: number; label?: string };
  joinUrl?: string;
};

/** Discord 官方服务器卡片：调 /api/discord/invite 拉取服务器信息 */
function DiscordWidget({ lang }: { lang: WidgetLang }) {
  const t = WIDGET_I18N[lang];
  const [state, setState] = useState<"loading" | "ok" | "err">("loading");
  const [data, setData] = useState<DiscordData | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { ok, json } = await fetchCached("/api/discord/invite");
        if (!alive) return;
        if (!ok || !json?.name) {
          setState("err");
          return;
        }
        setData(json);
        setState("ok");
      } catch {
        if (alive) setState("err");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const joinUrl = data?.joinUrl || "https://discord.gg/k63hRWt3fF";

  if (state === "loading")
    return (
      <WidgetShell icon={<MessageCircle className="h-4 w-4" />} title={t.officialDiscord}>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          <Skeleton className="h-4 w-28" />
        </div>
      </WidgetShell>
    );

  if (state === "err")
    return (
      <WidgetShell icon={<MessageCircle className="h-4 w-4" />} title={t.officialDiscord}>
        <span className="text-destructive">{t.discordFetchFailed}</span>
      </WidgetShell>
    );

  const d = data!;
  return (
    <WidgetShell
      icon={
        d.icon ? (
          <img src={d.icon} alt={d.name || ""} className="h-4 w-4 rounded" />
        ) : (
          <MessageCircle className="h-4 w-4" />
        )
      }
      title={d.name || t.officialDiscord}
    >
      {d.description && <div className="mb-1.5 text-sm text-foreground/90">{d.description}</div>}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {typeof d.memberCount === "number" && (
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {d.memberCount.toLocaleString(lang)} {t.discordMembers}
          </span>
        )}
        {typeof d.presenceCount === "number" && (
          <span className="inline-flex items-center gap-1">
            <Signal className="h-3.5 w-3.5" />
            {d.presenceCount.toLocaleString(lang)} {t.discordOnline}
          </span>
        )}
        {d.verificationLevel?.label && (
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            {d.verificationLevel.label}
          </span>
        )}
        <a
          href={joinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 text-primary hover:underline"
        >
          {t.joinServer}
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </WidgetShell>
  );
}
