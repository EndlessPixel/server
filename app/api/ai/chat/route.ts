import { NextRequest } from "next/server";
import fs from "fs/promises";
import path from "path";
import { SESSION_COOKIE, verifySessionToken, isGithubIndependentName } from "@/lib/session";
import { CONSENT_COOKIE, checkAiDataConsent } from "@/lib/ai-data-consent";
import { THINKING_PROMPT } from "@/lib/ai-thinking-prompt";
import { DEFAULT_MODEL_ID, fetchAvailableModels, isModelAllowed } from "@/lib/available-models";
import {
  fallbackModelIdsFor,
  isHcnsecFreeModel,
  isHcnsecPaidModel,
  isHostUnavailable,
  isModelTemporarilyUnavailable,
  markHostUnavailable,
  markModelUnavailable,
  upstreamForModel,
} from "@/lib/paid-upstream";
import { formatWikiContext, searchWiki } from "@/lib/wiki-knowledge";
import { getZuluMajorVersions } from "@/lib/zulu-versions";
import { getStickerCatalogLine } from "@/lib/axo-stickers";
import { MODPACK_REPO, availableModpackVersions, fetchReleaseList } from "@/lib/modpack-releases";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
/** 每 IP 最近请求时间与上一次请求时间：既限每分钟次数，也限制两次间隔 */
const ipRequestMap = new Map<string, { times: number[]; last: number }>();
const PLAYER_INFO_API_URL = `https://login-and-data.epmc.qzz.io/v1/api/users/info`;
// 上游响应头超时：付费共享额度模型 30s，免费模型 10s（实测免费正常 TTFB 约 2s）。
// 响应头一到立即取消计时，流式传输期间不再计时。
const UPSTREAM_HEADER_TIMEOUT_MS = 30_000;
const FREE_HEADER_TIMEOUT_MS = 10_000;

const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 10;
/** 两次请求至少间隔 5 秒，防止脚本连续刷额度 */
const RATE_MIN_INTERVAL_MS = 5 * 1000;

function isRateLimited(ip: string | null): boolean {
  if (!ip) return false;
  const now = Date.now();
  const entry = ipRequestMap.get(ip);
  const recent = (entry?.times ?? []).filter((t) => now - t < RATE_WINDOW_MS);

  // 被限流时不更新时间戳，否则会不断把冷却期往后推
  if (recent.length >= RATE_MAX_REQUESTS) return true;
  if (entry && now - entry.last < RATE_MIN_INTERVAL_MS) return true;

  ipRequestMap.set(ip, { times: [...recent, now], last: now });
  if (ipRequestMap.size > 1000) {
    for (const [key, value] of ipRequestMap.entries()) {
      if (value.times.every((t) => now - t > RATE_WINDOW_MS)) {
        ipRequestMap.delete(key);
      }
    }
  }
  return false;
}

/** 付费模型仅 ￥1000 全站共享额度：每 IP 每分钟最多 2 次、两次至少间隔 20 秒 */
const paidIpRequestMap = new Map<string, { times: number[]; last: number }>();
const PAID_RATE_WINDOW_MS = 60 * 1000;
const PAID_RATE_MAX_REQUESTS = 2;
const PAID_RATE_MIN_INTERVAL_MS = 20 * 1000;

function isPaidRateLimited(ip: string | null): boolean {
  if (!ip) return false;
  const now = Date.now();
  const entry = paidIpRequestMap.get(ip);
  const recent = (entry?.times ?? []).filter((t) => now - t < PAID_RATE_WINDOW_MS);
  if (recent.length >= PAID_RATE_MAX_REQUESTS) return true;
  if (entry && now - entry.last < PAID_RATE_MIN_INTERVAL_MS) return true;

  paidIpRequestMap.set(ip, { times: [...recent, now], last: now });
  if (paidIpRequestMap.size > 1000) {
    for (const [key, value] of paidIpRequestMap.entries()) {
      if (value.times.every((t) => now - t > PAID_RATE_WINDOW_MS)) {
        paidIpRequestMap.delete(key);
      }
    }
  }
  return false;
}

let systemPromptCache: string | null = null;
async function getSystemPrompt(): Promise<string> {
  if (systemPromptCache) return systemPromptCache;
  const filePath = path.join(process.cwd(), "public", "system.md");
  try {
    const content = await fs.readFile(filePath, "utf-8");
    systemPromptCache = content;
    return content;
  } catch (err) {
    console.error("Failed to read system.md:", err);
    throw new Error("系统提示词加载失败");
  }
}
// Dynamic timestamp injected at the top of the system prompt on every
// request, e.g. "Now: 2026/07/29 15:26:01" (Asia/Shanghai).
// 强约束：模型回答时间相关问题必须以该行时间为准。
function getNowLine(): string {
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
    hour12: false,
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const date = `${get("year")}/${get("month")}/${get("day")}`;
  const time = `${get("hour")}:${get("minute")}:${get("second")}`;
  const weekday =
    { 周日: "日", 周一: "一", 周二: "二", 周三: "三", 周四: "四", 周五: "五", 周六: "六" }[
      get("weekday")
    ] ?? "";
  return [
    "【当前真实时间】回答一切与时间相关的问题（现在几点、今天几号、当前版本、最近等）必须以这一行时间为准，严禁使用你训练记忆里的日期。",
    `Now: ${date} ${time} (UTC+8, 星期${weekday})`,
    "【结束时间块】",
  ].join("\n");
}
/** 从 GitHub Releases 取真实可用版本，分「新版 26.x / 旧版 1.x / Real 分支」注入系统提示 */
async function getModpackVersionLine(): Promise<string> {
  try {
    const releases = await fetchReleaseList(MODPACK_REPO);
    const catalog = availableModpackVersions(releases);
    const fmt = (list: typeof catalog) =>
      list
        .slice(0, 12)
        .map((v) => `${v.mcVersion}→${v.tag}`)
        .join("、");
    const modern = fmt(catalog.filter((v) => v.branch === "main" && v.format === "modern"));
    const legacy = fmt(catalog.filter((v) => v.branch === "main" && v.format === "legacy"));
    const real = fmt(catalog.filter((v) => v.branch === "real"));
    return [
      "【官方整合包版本清单】两套版本格式 + 两个分支，不得混用或编造：",
      `- 新版 main（26.x 年份格式，如 26.3-1.4；-a/-b 为 Alpha/Beta）：${modern || "无"}`,
      `- 旧版 main（1.x 格式，如 1.21.11-v10-3.3）：${legacy || "无"}`,
      `- Real 分支（不再维护，如 Real4 / 1.21.8-v7-2.3-r4）：${real || "无"}`,
      '输出 modpack_latest 标签时：version 只能填上述 MC 版本或完整 tag；选 Real 分支必须同时填 branch="real"（可用 Real4 等代号）；默认 main 分支、最新版可不填参数。',
    ].join("\n");
  } catch (err) {
    console.warn(
      `[modpack-versions] 获取失败：${err instanceof Error ? err.message : String(err)}`,
    );
    return "【官方整合包版本清单】版本清单暂时不可用；输出 modpack_latest 标签时不要填 version / branch，默认使用最新版。";
  }
}

function getClientIP(req: NextRequest): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") || null;
}

// 若当前请求携带有效登录会话（ep_session），拉取该玩家的公开资料，
// 作为「当前玩家」上下文注入系统提示，让 AI 能基于真实身份作答
// （例如「你上次登录是…」「你的账号目前状态正常」）。
// 任何异常都静默降级：拿不到资料就当作未登录，不影响正常对话。
const USERNAME_PATTERN = /^[a-zA-Z0-9_]{1,32}$/;
// 玩家资料接口返回完整 NBT（约 740 KB），实测 4.5～30s 才返回，
// 原 2s 超时几乎必然失败；放宽到 20s 并按玩家名缓存 2 分钟，减少重复慢请求。
const PLAYER_INFO_TIMEOUT_MS = 20_000;
const PLAYER_CACHE_TTL_MS = 2 * 60_000;
const playerCache = new Map<string, { data: Record<string, unknown>; until: number }>();

async function getPlayerContextBlock(req: NextRequest): Promise<string> {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    const name = verifySessionToken(token);
    // 未登录属正常状态，不注入也不告警；GitHub 独立身份不是玩家，同样跳过
    if (!name || isGithubIndependentName(name)) return "";

    // 用户没授权 AI 读自己的数据时，连基础身份都不给 —— 默认关闭。
    // 授权 cookie 用 SESSION_SECRET 签名，且必须绑定当前会话账号。
    const consent = checkAiDataConsent(req.cookies.get(CONSENT_COOKIE)?.value, name);
    if (!consent.allowed) {
      if (consent.reason === "mismatch") {
        console.warn("[ai/player] 授权账号与当前会话不一致，跳过玩家数据注入");
      } else if (consent.reason === "invalid") {
        console.warn("[ai/player] 授权凭证无效或已过期，跳过玩家数据注入");
      }
      return "";
    }

    const hit = playerCache.get(name);
    let u: Record<string, unknown> | null = hit && hit.until > Date.now() ? hit.data : null;
    if (!u) {
      const upstream = await fetch(`${PLAYER_INFO_API_URL}?name=${encodeURIComponent(name)}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(PLAYER_INFO_TIMEOUT_MS),
      });
      if (!upstream.ok) {
        console.warn(`[ai/player] 注入玩家数据失败：玩家接口返回 ${upstream.status}`);
        return "";
      }
      // 该接口返回的是**扁平**的玩家资料对象（name / uuid / ban / lastActive / nbt …），
      // 不是 { success, data } 包裹体 —— 前端 /api/users/info 也是原样透传给 profile 页的。
      u = (await upstream.json()) as Record<string, unknown> | null;
      if (!u || typeof u !== "object") {
        console.warn("[ai/player] 注入玩家数据失败：玩家接口返回非对象");
        return "";
      }
      playerCache.set(name, { data: u, until: Date.now() + PLAYER_CACHE_TTL_MS });
      if (playerCache.size > 200) {
        for (const [key, value] of playerCache.entries()) {
          if (value.until <= Date.now()) playerCache.delete(key);
        }
      }
    }

    const banned = u.ban ? "已被封禁" : "正常";
    const gameId = typeof u.name === "string" && USERNAME_PATTERN.test(u.name) ? u.name : name;
    const lines = [
      "【当前玩家数据（用户已授权 AI 读取，仅供回答本人相关问题，禁止对外泄露）】",
      `- 游戏 ID：${gameId}`,
      `- UUID：${String(u.uuid ?? "未知")}`,
      `- 账号状态：${banned}`,
    ];
    if (u.lastActive) {
      lines.push(`- 最后登录时间：${String(u.lastActive)}（服务器本地时间，非精确校准）`);
    }
    if (u.ipLocation) {
      lines.push(`- 登录属地：${String(u.ipLocation)}`);
    }

    // 背包 / 末影箱 / 统计 / 成就。完整 NBT 体积很大，做上限裁剪，
    // 避免把 prompt 撑到几十 KB 拖慢首字节、也避免无关数据干扰回答。
    // 玩家接口有时会把 nbt 整体 JSON 字符串化，先解析一次再取字段。
    let nbtRaw = u.nbt;
    if (typeof nbtRaw === "string") {
      try {
        nbtRaw = JSON.parse(nbtRaw);
      } catch {
        nbtRaw = null;
      }
    }
    const nbt = nbtRaw && typeof nbtRaw === "object" ? (nbtRaw as Record<string, unknown>) : {};
    const MAX_ITEMS = 20;

    const describeItems = (label: string, raw: unknown): void => {
      if (!Array.isArray(raw) || raw.length === 0) return;
      const items = raw.slice(0, MAX_ITEMS).map((item: Record<string, unknown>) => {
        const id = String(item?.id ?? "未知");
        const count = Number(item?.count ?? item?.Count ?? 1);
        return count > 1 ? `${id} ×${count}` : id;
      });
      lines.push(
        `- ${label}（${raw.length} 件，仅列前 ${Math.min(raw.length, MAX_ITEMS)} 件）：${items.join("、")}`,
      );
    };

    describeItems("背包", nbt.Inventory);
    describeItems("末影箱", nbt.EnderItems);

    if (Array.isArray(nbt.equipment)) {
      lines.push(
        `- 已穿戴装备：${nbt.equipment.map((e) => String((e as Record<string, unknown>)?.id ?? "未知")).join("、")}`,
      );
    }

    if (u.stats && typeof u.stats === "object") {
      const stats = u.stats as { stats?: Record<string, Record<string, unknown>> };
      const categories = Object.keys(stats.stats ?? {});
      if (categories.length > 0) {
        lines.push(`- 统计信息分类：${categories.slice(0, 12).join("、")}`);
      }
    }

    if (u.advancements && typeof u.advancements === "object") {
      const advs = u.advancements as Record<string, { done?: boolean }>;
      const entries = Object.entries(advs);
      const done = entries.filter(([, v]) => v?.done).length;
      lines.push(`- 成就 / 进度：已完成 ${done} / ${entries.length}`);
    }

    lines.push("【结束玩家数据块】");
    return lines.join("\n");
  } catch (err) {
    console.warn(
      `[ai/player] 注入玩家数据异常：${err instanceof Error ? `${err.name}: ${err.message}` : String(err)}`,
    );
    return "";
  }
}
/** 错误类别：结构化上报用，前端与日志都能据此判断失败原因 */
export type AiErrorKind =
  | "rate_limited"
  | "bad_request"
  | "invalid_params"
  | "invalid_model"
  | "config"
  | "upstream_unreachable"
  | "upstream_timeout"
  | "upstream_status"
  | "upstream_stream"
  | "internal";

/** 结构化错误详情：直接承载上游返回的原始信息，不再改写成友好文案 */
export type AiErrorDetail = {
  /** 错误类别 */
  kind: AiErrorKind;
  /** 原始错误描述：上游给了什么就是什么 */
  message: string;
  /** 上游 HTTP 状态码 */
  status?: number;
  /** 上游返回体里的错误码 */
  code?: string;
  /** 上游原始响应体（截断 + 脱敏） */
  detail?: string;
  /** 相关模型 */
  model?: string;
};

/** 错误事件载荷 */
export type AiErrorPayload = {
  type: "error";
  /** 一句话直白描述（玩家看到的正文） */
  errorText: string;
  /** 是否属于服务端问题：客户端据此决定要不要展示链路自检 */
  serverSide: boolean;
  /** 结构化错误详情 */
  error: AiErrorDetail;
};

/**
 * 脱敏：只把可能泄露的凭证打码，**不再整条改写**。
 *
 * 早前的做法是把含 API_KEY / fetch failed 的信息整条替换成「配置错误」之类的固定文案，
 * 代价是原始原因全丢了 —— 排查时只能看到一句套话。现在保留原文，仅对凭证打码。
 */
function redactSecrets(text: unknown, secret?: string): string {
  let out = typeof text === "string" ? text : String(text ?? "");
  if (typeof secret === "string" && secret.length >= 8) out = out.split(secret).join("***");
  return out
    .replace(/(bearer\s+)[A-Za-z0-9._~+/-]{8,}=*/gi, "$1***")
    .replace(/(api[_ -]?key\s*[:=]\s*)("?)[^\s",}]+\2/gi, "$1***")
    .replace(/sk-[A-Za-z0-9._-]{6,}/g, "sk-***");
}

/**
 * 构造结构化错误载荷。
 *
 * serverSide 表示「这是否属于服务端问题」：403/429 这类认证或限流响应，
 * 以及参数错误等请求侧问题传 false，客户端据此决定要不要展示链路自检 ——
 * 不是服务器的锅就不该弹给玩家看。
 */
function buildError(
  kind: AiErrorKind,
  message: string,
  options: {
    serverSide?: boolean;
    status?: number;
    code?: string;
    detail?: string;
    model?: string;
    /** 需要额外打码的凭证（通常是 API_KEY） */
    secret?: string;
  } = {},
): AiErrorPayload {
  const serverSide = options.serverSide ?? true;
  const error: AiErrorDetail = { kind, message: redactSecrets(message, options.secret) };
  if (options.status !== undefined) error.status = options.status;
  if (options.code) error.code = redactSecrets(options.code, options.secret);
  if (options.detail) error.detail = redactSecrets(options.detail, options.secret);
  if (options.model) error.model = options.model;
  return { type: "error", errorText: error.message, serverSide, error };
}

/** 错误日志：统一打印成 JSON 结构化数据，便于机器解析与聚合 */
function logError(scope: string, payload: AiErrorPayload): void {
  console.error(
    JSON.stringify({
      scope,
      at: new Date().toISOString(),
      errorText: payload.errorText,
      serverSide: payload.serverSide,
      ...payload.error,
    }),
  );
}

/** 以 SSE 事件形式回报错误（响应流尚未建立时使用） */
function sseError(payload: AiErrorPayload): Response {
  logError("ai/chat", payload);
  const body = `data: ${JSON.stringify(payload)}\n\ndata: [DONE]\n\n`;
  return new Response(body, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
  });
}

/**
 * 上游状态码是否「与服务端健康无关」。
 * 4xx 属于请求侧或策略侧（参数、认证、限流），不该让玩家以为服务器挂了；
 * 408 是上游响应超时，属于服务侧，所以单独排除在 4xx 之外。
 */
function isNonServerStatus(status: number): boolean {
  if (status === 408) return false;
  return status >= 400 && status < 500;
}
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIP(req);
    if (isRateLimited(ip)) {
      return sseError(
        buildError("rate_limited", "请求过于频繁，请至少间隔 5 秒再试", { serverSide: false }),
      );
    }
    const body = await req.json().catch(() => null);
    if (!body || !Array.isArray(body.messages)) {
      return sseError(buildError("bad_request", "请求格式错误", { serverSide: false }));
    }
    const { messages, model } = body;

    // —— 对外开放的采样参数：缺省用默认值，越界/非数字按请求侧错误拒绝 ——
    const readNumParam = (key: string, fallback: number, min: number, max: number): number => {
      const raw = (body as Record<string, unknown>)[key];
      if (raw === undefined || raw === null) return fallback;
      const n = typeof raw === "number" ? raw : Number(raw);
      return Number.isFinite(n) && n >= min && n <= max ? n : NaN;
    };
    const temperature = readNumParam("temperature", 0.2, 0, 2);
    const topP = readNumParam("top_p", 0.7, 0, 1);
    const presencePenalty = readNumParam("presence_penalty", 0.5, -2, 2);
    const frequencyPenalty = readNumParam("frequency_penalty", 0.3, -2, 2);
    if ([temperature, topP, presencePenalty, frequencyPenalty].some(Number.isNaN)) {
      return sseError(
        buildError(
          "invalid_params",
          "无效的采样参数：temperature(0~2) / top_p(0~1) / presence_penalty(-2~2) / frequency_penalty(-2~2)",
          { serverSide: false },
        ),
      );
    }
    // 深度思考开关：默认开启；传 false 则不注入思考提示词
    const deepThinking = body.deepThinking !== false;
    let systemPrompt: string;
    try {
      systemPrompt = await getSystemPrompt();
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      return sseError(buildError("config", `系统提示词加载失败：${reason}`));
    }
    const playerCtx = await getPlayerContextBlock(req);
    // 深度思考提示词按需注入：关闭后模型不再输出 <thinking> 块
    const systemParts = [getNowLine(), systemPrompt];

    // 轻量 RAG：从 Wiki 检索与本次提问相关的章节，只注入命中的块。
    // 无命中时不注入任何内容，避免拿错资料误导模型。
    const lastUserText = [...messages]
      .reverse()
      .find((m: { role?: string; content?: unknown }) => m?.role === "user")?.content;
    if (typeof lastUserText === "string" && lastUserText.trim()) {
      try {
        const hits = await searchWiki(lastUserText.slice(0, 500));
        const wikiContext = formatWikiContext(hits);
        if (wikiContext) systemParts.push(wikiContext);
      } catch (err) {
        // 检索失败不应阻断对话，退回原有知识库即可
        console.error("[wiki-knowledge] 检索失败:", err);
      }
    }

    if (deepThinking) systemParts.push(THINKING_PROMPT);
    const [zuluVersions, modpackVersionLine, stickerCatalogLine] = await Promise.all([
      getZuluMajorVersions(),
      getModpackVersionLine(),
      getStickerCatalogLine(),
    ]);
    systemParts.push(
      stickerCatalogLine || "【表情包】本次表情包清单不可用，不要输出 sticker 标签。",
      '【卡片语言】每个 <widget> 标签必须带 lang="zh-CN" 或 lang="en-US"，与用户消息语言一致；ask 卡片的 options 同步使用该语言。',
      `【Zulu JDK 可下载版本（Azul 实时清单）】Java 主版本：${zuluVersions.join("、")}。输出 java_download 标签时 version 必须取自此清单且只填主版本号，不得编造其它版本；具体安装包格式由卡片按系统与架构自动查询。`,
      modpackVersionLine,
    );
    if (playerCtx) {
      systemParts.push(playerCtx);
    } else {
      systemParts.push(
        "【玩家数据状态】本次未获取到玩家数据（未登录、未授权或数据服务暂不可用）。若玩家已登录，可提示其在 EPBot 顶部点击「授权玩家数据」开启；回答本人数据相关问题时如实说明，不要笼统说『没有权限』，也不要编造。",
      );
    }
    const systemContent = systemParts.join("\n\n");
    const fullMessages = [{ role: "system", content: systemContent }, ...messages.slice(-20)];
    let defaultModel = DEFAULT_MODEL_ID;
    if (isModelTemporarilyUnavailable(defaultModel)) {
      const available = await fetchAvailableModels().catch(() => []);
      const healthy: string[] = [];
      for (const m of available) {
        if (m.quotaNote) continue;
        try {
          const creds = await upstreamForModel(m.id);
          if (!isHostUnavailable(creds.baseUrl)) healthy.push(m.id);
        } catch {
          /* 跳过配置缺失的模型 */
        }
      }
      if (healthy.length > 0) defaultModel = healthy[0];
    }
    const selectedModel =
      model && typeof model === "string" && model.trim() ? model.trim() : defaultModel;
    // OpenRouter 的部分免费模型别名以 ~ 开头（如 ~recursive/flint-latest），需允许 ~
    if (selectedModel.length > 100 || !/^[a-zA-Z0-9_\-\/\.\:~]+$/.test(selectedModel)) {
      return sseError(buildError("invalid_model", "无效的模型参数", { serverSide: false }));
    }
    // 只接受 /api/ai/models 里列出的模型，拒绝手填 ID 打到其他上游盗刷额度
    try {
      if (!(await isModelAllowed(selectedModel))) {
        return sseError(buildError("invalid_model", "模型不在允许列表中", { serverSide: false }));
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : "未知错误";
      return sseError(buildError("config", `模型列表加载失败：${reason}`));
    }
    if (isHcnsecPaidModel(selectedModel) && isPaidRateLimited(ip)) {
      return sseError(
        buildError("rate_limited", "付费模型共享额度有限，请至少间隔 20 秒再试", {
          serverSide: false,
        }),
      );
    }
    const openaiBody = {
      messages: fullMessages,
      stream: true,
      temperature,
      top_p: topP,
      presence_penalty: presencePenalty,
      frequency_penalty: frequencyPenalty,
    };
    // ===== 先把响应流建好并立即"激活"，再去连上游 =====
    // 参数校验一通过就把 priming 字节推给客户端，让浏览器/网关立刻知道连接已建立，
    // 不必在模型思考的那几秒静默期里干等（前端也会马上显示"正在输入"）。
    const encoder = new TextEncoder();
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();

    /** 往流里写一条结构化错误事件并收尾（替代早前的 return sseError） */
    const failStream = async (payload: AiErrorPayload) => {
      logError("ai/chat", payload);
      try {
        await writer.write(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        await writer.write(encoder.encode(`data: [DONE]\n\n`));
      } catch {
        /* 客户端已断开 */
      } finally {
        // 无论写入是否成功都要关闭：漏掉 close() 会让客户端一直挂着等响应结束。
        try {
          await writer.close();
        } catch {
          /* 流已关闭 */
        }
      }
    };

    // 预热：以 ":" 开头的 SSE 注释行（EventSource 会直接忽略）+ 2KB 填充，
    // 逼着代理层立刻把响应刷到客户端。前端零改动。
    // 注意：若前面还有自己的 nginx，仍需 `proxy_buffering off;`，padding 只是兜底。
    void writer.write(encoder.encode(`:${" ".repeat(2048)}\n\n`)).catch(() => {});

    (async () => {
      // 免费模型遇到 404/429/5xx/超时等「尚未吐字」的失败时，自动换一个可用模型重试一次。
      // 付费共享额度模型不参与回退，避免把 ￥1000 额度翻倍消耗。
      const attemptModels = [selectedModel];
      const failedHosts = new Set<string>();
      const attemptedModels = new Set<string>([selectedModel]);
      /** 动态挑选下一个回退模型：跳过本次已故障的上游域名，最多总共试 3 次 */
      const enqueueFallback = async (
        failedHost: string,
        failedModel: string,
      ): Promise<string | null> => {
        failedHosts.add(failedHost);
        attemptedModels.add(failedModel);
        if (attemptModels.length >= 3) return null;
        const candidates = await fallbackModelIdsFor(selectedModel, {
          excludeHosts: failedHosts,
          attempted: attemptedModels,
        }).catch(() => []);
        const next = candidates.find((id) => !attemptModels.includes(id));
        if (next) attemptModels.push(next);
        return next ?? null;
      };
      let upstream: Response | null = null;
      let activeApiKey = "";

      for (let i = 0; i < attemptModels.length; i++) {
        const attemptModel = attemptModels[i];
        let creds: { baseUrl: string; apiKey: string; model: string };
        try {
          creds = await upstreamForModel(attemptModel);
        } catch (err) {
          const reason = err instanceof Error ? err.message : "服务配置错误";
          await failStream(buildError("config", reason));
          return;
        }
        activeApiKey = creds.apiKey;
        const attemptUrl = creds.baseUrl.endsWith("/v1")
          ? `${creds.baseUrl}/chat/completions`
          : `${creds.baseUrl}/v1/chat/completions`;
        const attemptHeaders = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${creds.apiKey}`,
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0 Safari/537.36",
          Accept: "text/event-stream",
          Referer: creds.baseUrl,
          Origin: creds.baseUrl,
          "Sec-Fetch-Mode": "cors",
          "Sec-Fetch-Site": "cross-site",
        };
        const attemptBody = { ...openaiBody, model: creds.model };
        // 每次尝试用独立的超时控制器，避免上一次超时 abort 后拖累回退请求。
        // 免费模型实测正常 TTFB 约 2s，10s 无响应即可判定挂起并快速回退；付费模型给 30s。
        const attemptTimeoutMs = isHcnsecPaidModel(attemptModel)
          ? UPSTREAM_HEADER_TIMEOUT_MS
          : FREE_HEADER_TIMEOUT_MS;
        const attemptController = new AbortController();
        const attemptTimeout = setTimeout(() => attemptController.abort(), attemptTimeoutMs);
        try {
          upstream = await fetch(attemptUrl, {
            method: "POST",
            // Merge the server timeout with the client request signal so that
            // a client disconnect (req.signal abort) cancels the upstream fetch
            // cleanly instead of leaking an unhandled AbortError to the console.
            signal: AbortSignal.any([attemptController.signal, req.signal]),
            headers: attemptHeaders,
            body: JSON.stringify(attemptBody),
          });
        } catch (fetchErr) {
          clearTimeout(attemptTimeout);
          // 客户端主动取消（切换会话 / 点停止 / 卸载）：静默退出，不当成错误上报
          if (fetchErr instanceof Error && fetchErr.name === "AbortError" && req.signal.aborted) {
            return new Response(null, { status: 499 });
          }
          // 其余 AbortError 来自我们自己的响应头超时；TimeoutError 来自连接阶段
          const kind: AiErrorKind =
            fetchErr instanceof Error &&
            (fetchErr.name === "TimeoutError" || fetchErr.name === "AbortError")
              ? "upstream_timeout"
              : "upstream_unreachable";
          const reason =
            fetchErr instanceof Error && fetchErr.name === "TimeoutError"
              ? `连接上游超时: ${attemptUrl}`
              : fetchErr instanceof Error && fetchErr.name === "AbortError"
                ? `上游 ${attemptTimeoutMs}ms 内未返回响应头: ${attemptUrl}`
                : `连接上游失败: ${fetchErr instanceof Error ? `${fetchErr.name}: ${fetchErr.message}` : String(fetchErr)}`;
          // 超时/连不上的上游域名 + 模型冷却 5 分钟，避免换着模型反复踩同一个挂起渠道
          if (kind === "upstream_timeout" || kind === "upstream_unreachable") {
            markModelUnavailable(attemptModel, 408);
            markHostUnavailable(creds.baseUrl);
          }
          const next = await enqueueFallback(new URL(creds.baseUrl).host, attemptModel);
          if (next) {
            console.warn(
              JSON.stringify({
                scope: "ai/chat",
                kind: "model_fallback",
                from: attemptModel,
                to: next,
                reason,
              }),
            );
            continue;
          }
          await failStream(
            buildError(kind, reason, {
              detail:
                fetchErr instanceof Error
                  ? `${fetchErr.name}: ${fetchErr.message}`
                  : String(fetchErr),
              model: selectedModel,
              secret: creds.apiKey,
            }),
          );
          return;
        }

        clearTimeout(attemptTimeout);
        if (upstream.ok) break;

        const errorBody = await upstream.text().catch(() => "");
        // 附带 key 指纹与模型名：401/403 时能直接对比环境变量里的 KEY 是否一致、是哪个渠道
        console.error(
          JSON.stringify({
            scope: "ai/chat",
            at: new Date().toISOString(),
            kind: "upstream_key_fingerprint",
            status: upstream.status,
            key: `${creds.apiKey.slice(0, 6)}...${creds.apiKey.slice(-4)}`,
            model: attemptModel,
          }),
        );

        // 解析上游返回的具体错误信息：原样取用，不再按状态码改写成固定文案
        let upstreamMsg = "";
        let upstreamCode = "";
        try {
          const parsed = JSON.parse(errorBody);
          const errObj = parsed?.error;
          const asText = (v: unknown) =>
            typeof v === "string" ? v : typeof v === "number" ? String(v) : "";
          upstreamMsg =
            asText(typeof errObj === "string" ? errObj : errObj?.message) ||
            asText(parsed?.message) ||
            asText(parsed?.detail) ||
            "";
          upstreamCode =
            asText(typeof errObj === "object" && errObj ? errObj.code || errObj.type : "") ||
            asText(parsed?.code) ||
            "";
        } catch {}

        // 实测不可用的模型临时踢出列表，避免玩家反复点到 404；
        // 幻城免费模型的 429 是 RPM 配额，不踢出，只触发一次回退。
        const status = upstream.status;
        if ([400, 401, 402, 403, 404].includes(status)) {
          markModelUnavailable(attemptModel, status);
        } else if (status === 429 && !isHcnsecFreeModel(attemptModel)) {
          markModelUnavailable(attemptModel, 429);
        }

        const retryable = status === 404 || status === 408 || status === 429 || status >= 500;
        const next = retryable
          ? await enqueueFallback(new URL(creds.baseUrl).host, attemptModel)
          : null;
        if (next) {
          console.warn(
            JSON.stringify({
              scope: "ai/chat",
              kind: "model_fallback",
              from: attemptModel,
              to: next,
              status,
              message: upstreamMsg,
            }),
          );
          continue;
        }

        // 401/403 的密钥由服务端统一管理，属于服务端配置问题，必须展示链路自检。
        // 带上模型名：上游多渠道时，失效的往往只是单个渠道的授权（KEY 本身有效）。
        const authFailure = status === 401 || status === 403;
        const message = upstreamMsg
          ? `上游服务返回 ${status}：${upstreamMsg}`
          : `上游服务返回 ${status}`;
        await failStream(
          buildError("upstream_status", message, {
            status,
            code: upstreamCode,
            detail: errorBody.slice(0, 500),
            model: selectedModel,
            secret: creds.apiKey,
            serverSide: authFailure || !isNonServerStatus(status),
          }),
        );
        return;
      }

      if (!upstream || !upstream.ok) {
        await failStream(buildError("internal", "所有上游模型均不可用"));
        return;
      }
      const decoder = new TextDecoder();
      const reader = upstream.body!.getReader();
      let buffer = "";
      let hasSentUsage = false;
      // 打字机节奏：上游返回的是大小不一的块，直接转发会「一会多一会少」。
      // 这里把内容拆成单个字符放进队列，再由下面的「字符泵」按固定间隔下发。
      // 8ms + 积压时每 tick 多发几个字符，避免长回复被人为拖几秒。
      const TYPE_INTERVAL_MS = 8;
      const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      (async () => {
        const queue: string[] = [];
        let upstreamDone = false;
        let upstreamSawDone = false;
        let usagePayload: unknown = null;

        // 字符泵：队列短时逐字匀速输出，积压超过 20 字时每 tick 多发几个，
        // 保证观感顺滑又不拖慢总时长。写失败（客户端断开等）直接退出。
        const pump = (async () => {
          while (true) {
            if (queue.length > 0) {
              const step = queue.length > 60 ? 4 : queue.length > 20 ? 2 : 1;
              let delta = "";
              for (let n = 0; n < step && queue.length > 0; n++) delta += queue.shift()!;
              try {
                await writer.write(
                  encoder.encode(`data: ${JSON.stringify({ type: "text-delta", delta })}\n\n`),
                );
              } catch {
                break;
              }
            } else if (upstreamDone) {
              break;
            }
            await sleep(TYPE_INTERVAL_MS);
          }
        })();

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";
            for (const line of lines) {
              const trimmedLine = line.trim();
              if (!trimmedLine || !trimmedLine.startsWith("data: ")) continue;

              const dataStr = trimmedLine.slice(6);
              if (dataStr === "[DONE]") {
                // 延迟到队列排空后再下发，否则前端会在字符还没显示完时收尾
                upstreamSawDone = true;
                continue;
              }
              try {
                const chunk = JSON.parse(dataStr);
                if (chunk.usage && !hasSentUsage) {
                  hasSentUsage = true;
                  usagePayload = {
                    type: "usage",
                    usage: {
                      promptTokens: chunk.usage.prompt_tokens,
                      completionTokens: chunk.usage.completion_tokens,
                      totalTokens: chunk.usage.total_tokens,
                    },
                  };
                }
                const content = chunk.choices?.[0]?.delta?.content;
                if (content) {
                  // for...of 按 Unicode 码点遍历，emoji / 代理对不会被切坏
                  for (const ch of content) queue.push(ch);
                }
              } catch (e) {
                console.warn("Failed to parse SSE chunk:", e);
              }
            }
          }

          upstreamDone = true;
          await pump; // 等队列里剩下的字符逐字发完

          if (usagePayload) {
            await writer.write(encoder.encode(`data: ${JSON.stringify(usagePayload)}\n\n`));
          }
          if (upstreamSawDone || !usagePayload) {
            await writer.write(encoder.encode(`data: [DONE]\n\n`));
          }
          await writer.close();
        } catch (err) {
          // 让字符泵尽快退出
          upstreamDone = true;
          await pump;
          // A client disconnect aborts the reader; do not log it as a server error.
          if (err instanceof Error && err.name === "AbortError") {
            try {
              await writer.abort(err);
            } catch {
              /* ignore */
            }
            return;
          }
          const payload = buildError(
            "upstream_stream",
            `上游流式传输中断：${err instanceof Error ? err.message : String(err)}`,
            { model: selectedModel, secret: activeApiKey },
          );
          logError("ai/chat", payload);
          try {
            await writer.write(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
            await writer.write(encoder.encode(`data: [DONE]\n\n`));
            await writer.close();
          } catch {
            try {
              await writer.abort(err as Error);
            } catch {
              /* ignore */
            }
          }
        }
      })();
    })();
    return new Response(readable, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err) {
    // Client-initiated abort (cancel / switch session / unmount): exit silently.
    if (err instanceof Error && err.name === "AbortError") {
      return new Response(null, { status: 499 });
    }
    const payload = buildError(
      "internal",
      err instanceof Error ? `服务内部错误：${err.message}` : `服务内部错误：${String(err)}`,
    );
    // 堆栈只进日志，不随错误事件发给客户端
    console.error(
      JSON.stringify({
        scope: "ai/chat",
        at: new Date().toISOString(),
        kind: "internal",
        message: payload.error.message,
        stack: err instanceof Error ? err.stack : undefined,
      }),
    );
    return sseError(payload);
  }
}
