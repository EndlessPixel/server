/**
 * 模型上游路由。
 *
 * - 幻城：人工指定的免费 / ￥1000 共享额度付费模型，走 PAID_API_BASE_URL / PAID_API_KEY。
 * - OpenRouter：只取 `/v1/models` 中带 `:free` 后缀的模型，动态获取并缓存；
 *   对外（前端列表与本站 /api/ai/chat 的 model 参数）统一去掉 `:free`，
 *   真正请求 OpenRouter 时再补回 `:free`，让前后端都不出现这个后缀。
 * - 硅基流动：0 元模型清单（其 `/v1/models` 不返回价格，无法动态筛免费），
 *   仅在配置 SILICONFLOW_API_KEY 时启用，作为国内直连的稳定备用线路。
 * - DemorApi（朋友的中转）：配置 KMSZ_API_KEY 时动态拉取 `/v1/models`，
 *   过滤掉已确认的别名模型，作为可选渠道与回退候选。
 *
 * `markModelUnavailable` 记录实测不可用的模型，避免把 404 的目录条目继续推给玩家。
 */

/** 幻城免费额度模型 ID，大小写需与上游 /v1/models 一致 */
export const HCNSEC_FREE_MODEL_IDS = new Set(["Qwen3.8-Flash-Next", "MiniMax-M3.1-Flash"]);

/** 幻城付费模型：仅 ￥1000 全站共享额度，需节省使用并走更严格限流 */
export const HCNSEC_PAID_MODEL_IDS = new Set(["DeepSeek-V4.1-Flash", "glm-5.3-flash", "step-5"]);

export const HCNSEC_PAID_QUOTA_NOTE = "仅￥1000全站共享额度，请节省使用";

export const HCNSEC_MODEL_IDS = new Set([...HCNSEC_FREE_MODEL_IDS, ...HCNSEC_PAID_MODEL_IDS]);

/**
 * 硅基流动 0 元模型清单（按账号实测可用，2026-12-26）。
 * 顺序即模型列表与回退优先级；免费清单会调整，若上游返回 404/403 会自动临时剔除。
 */
export const SILICONFLOW_FREE_MODEL_IDS = [
  "Qwen/Qwen3-8B",
  "deepseek-ai/DeepSeek-R1-0528-Qwen3-8B",
  "THUDM/GLM-Z1-9B-0414",
  "Qwen/Qwen3.5-4B",
  "Qwen/Qwen2.5-7B-Instruct",
] as const;

export function isHcnsecPaidModel(modelId: string): boolean {
  return HCNSEC_PAID_MODEL_IDS.has(modelId);
}

export function isHcnsecFreeModel(modelId: string): boolean {
  return HCNSEC_FREE_MODEL_IDS.has(modelId);
}

export function hasSiliconFlowKey(): boolean {
  return Boolean(process.env.SILICONFLOW_API_KEY?.trim());
}

export function isSiliconFlowModel(modelId: string): boolean {
  return hasSiliconFlowKey() && (SILICONFLOW_FREE_MODEL_IDS as readonly string[]).includes(modelId);
}

/** DemorApi 里已确认只是 agnes-3.0-flash 别名的条目，不重复展示 */
const KMSZ_IGNORE_MODEL_IDS = new Set(["demo-1.0-flash"]);

const DYNAMIC_MODELS_TTL = 5 * 60_000;
/** 上游 /models 抖动时不要每次请求都重试，30 秒后再探测一次 */
const DYNAMIC_MODELS_RETRY_TTL = 30_000;

let kmszModelIds: string[] = [];
let kmszRefreshAt = 0;
let kmszLoading: Promise<string[]> | null = null;

let openrouterFreeIds: string[] = [];
let openrouterRefreshAt = 0;
let openrouterLoading: Promise<string[]> | null = null;

/** 实测不可用的模型：404/401/402/403 拉黑 30 分钟，429 拉黑 5 分钟 */
const unavailableUntil = new Map<string, number>();
const UNAVAILABLE_TTL_MS = 30 * 60_000;
const RATE_LIMIT_TTL_MS = 5 * 60_000;

export function markModelUnavailable(modelId: string, status?: number): void {
  // 429（限流）与 408（超时无响应）5 分钟后重试；401/403/404 等 30 分钟
  const ttl = status === 429 || status === 408 ? RATE_LIMIT_TTL_MS : UNAVAILABLE_TTL_MS;
  unavailableUntil.set(modelId, Date.now() + ttl);
}

export function isModelTemporarilyUnavailable(modelId: string): boolean {
  const until = unavailableUntil.get(modelId);
  if (!until) return false;
  if (until > Date.now()) return true;
  unavailableUntil.delete(modelId);
  return false;
}

/** 整个上游域名超时/不可达时冷却 5 分钟，避免同一挂起渠道换模型反复试 */
const hostCooldown = new Map<string, number>();
export function markHostUnavailable(baseUrl: string, ttlMs = RATE_LIMIT_TTL_MS): void {
  try {
    hostCooldown.set(new URL(baseUrl).host, Date.now() + ttlMs);
  } catch {
    /* 忽略非法 baseUrl */
  }
}
export function isHostUnavailable(baseUrl: string): boolean {
  try {
    const until = hostCooldown.get(new URL(baseUrl).host);
    if (!until) return false;
    if (until > Date.now()) return true;
    hostCooldown.delete(new URL(baseUrl).host);
    return false;
  } catch {
    return false;
  }
}

export function stripFreeSuffix(id: string): string {
  return id.endsWith(":free") ? id.slice(0, -5) : id;
}

function openrouterCredentials(): { baseUrl: string; apiKey: string } {
  const baseUrl =
    process.env.OPENROUTER_API_BASE_URL?.trim().replace(/\/+$/, "") ||
    "https://openrouter.ai/api/v1";
  const apiKey = process.env.OPENROUTER_API_KEY?.trim() || "";
  return { baseUrl, apiKey };
}

function siliconFlowCredentials(): { baseUrl: string; apiKey: string } {
  const baseUrl =
    process.env.SILICONFLOW_API_BASE_URL?.trim().replace(/\/+$/, "") ||
    "https://api.siliconflow.cn/v1";
  const apiKey = process.env.SILICONFLOW_API_KEY?.trim() || "";
  return { baseUrl, apiKey };
}

export function hasKmszKey(): boolean {
  return Boolean(process.env.KMSZ_API_KEY?.trim());
}

function kmszCredentials(): { baseUrl: string; apiKey: string } {
  const baseUrl =
    process.env.KMSZ_API_BASE_URL?.trim().replace(/\/+$/, "") || "http://ai.kmsz.club/v1";
  const apiKey = process.env.KMSZ_API_KEY?.trim() || "";
  return { baseUrl, apiKey };
}

/** 从 DemorApi 动态拉取可用模型；失败时保留上次缓存并降级为空列表，绝不拖垮整站模型列表 */
export async function loadKmszModelIds(): Promise<string[]> {
  const now = Date.now();
  if (now < kmszRefreshAt) return kmszModelIds;
  if (kmszLoading) return kmszLoading;

  kmszLoading = (async () => {
    const { baseUrl, apiKey } = kmszCredentials();
    if (!apiKey) {
      kmszRefreshAt = now + DYNAMIC_MODELS_TTL;
      return kmszModelIds;
    }
    try {
      const res = await fetch(`${baseUrl}/models`, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`DemorApi /models 返回 ${res.status}`);
      const json = (await res.json()) as { data?: Array<{ id?: unknown }> };
      const list = Array.isArray(json?.data) ? json.data : [];
      kmszModelIds = list
        .map((m) => m?.id)
        .filter((id): id is string => typeof id === "string" && !KMSZ_IGNORE_MODEL_IDS.has(id));
      kmszRefreshAt = Date.now() + DYNAMIC_MODELS_TTL;
    } catch (err) {
      console.warn(
        `[models] DemorApi 模型列表加载失败：${err instanceof Error ? err.message : String(err)}`,
      );
      kmszRefreshAt = Date.now() + DYNAMIC_MODELS_RETRY_TTL;
    }
    return kmszModelIds;
  })().finally(() => {
    kmszLoading = null;
  });

  return kmszLoading;
}

export async function isKmszModel(modelId: string): Promise<boolean> {
  if (!hasKmszKey()) return false;
  return (await loadKmszModelIds()).includes(modelId);
}

export async function getAvailableKmszIds(): Promise<string[]> {
  const ids = await loadKmszModelIds();
  return ids.filter((id) => !isModelTemporarilyUnavailable(id));
}

/** 从 OpenRouter 动态拉取所有 :free 模型，对外 ID 去掉后缀；失败时保留上次缓存并降级 */
export async function loadOpenRouterFreeIds(): Promise<string[]> {
  const now = Date.now();
  if (now < openrouterRefreshAt) return openrouterFreeIds;
  if (openrouterLoading) return openrouterLoading;

  openrouterLoading = (async () => {
    const { baseUrl, apiKey } = openrouterCredentials();
    if (!apiKey) {
      openrouterRefreshAt = now + DYNAMIC_MODELS_TTL;
      return openrouterFreeIds;
    }
    try {
      const res = await fetch(`${baseUrl}/models`, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`OpenRouter /models 返回 ${res.status}`);
      const json = (await res.json()) as { data?: Array<{ id?: unknown }> };
      const list = Array.isArray(json?.data) ? json.data : [];
      openrouterFreeIds = list
        .map((m) => m?.id)
        .filter((id): id is string => typeof id === "string" && id.endsWith(":free"))
        .map(stripFreeSuffix);
      openrouterRefreshAt = Date.now() + DYNAMIC_MODELS_TTL;
    } catch (err) {
      console.warn(
        `[models] OpenRouter 模型列表加载失败：${err instanceof Error ? err.message : String(err)}`,
      );
      openrouterRefreshAt = Date.now() + DYNAMIC_MODELS_RETRY_TTL;
    }
    return openrouterFreeIds;
  })().finally(() => {
    openrouterLoading = null;
  });

  return openrouterLoading;
}

/** 展示给玩家的 OpenRouter 模型：过滤掉实测不可用的条目 */
export async function getAvailableOpenRouterIds(): Promise<string[]> {
  const ids = await loadOpenRouterFreeIds();
  return ids.filter((id) => !isModelTemporarilyUnavailable(id));
}

/** 展示给玩家的硅基流动 0 元模型：仅在配置了 Key 时返回 */
export function getAvailableSiliconFlowIds(): string[] {
  if (!hasSiliconFlowKey()) return [];
  return (SILICONFLOW_FREE_MODEL_IDS as readonly string[]).filter(
    (id) => !isModelTemporarilyUnavailable(id),
  );
}

export async function isOpenRouterModel(modelId: string): Promise<boolean> {
  const ids = await loadOpenRouterFreeIds();
  return ids.includes(stripFreeSuffix(modelId));
}

export async function isPaidModel(modelId: string): Promise<boolean> {
  return (
    HCNSEC_MODEL_IDS.has(modelId) ||
    (await isKmszModel(modelId)) ||
    (await isOpenRouterModel(modelId))
  );
}

/** 免费/非共享额度模型才允许自动回退，避免烧掉 ￥1000 共享额度 */
export async function isFreeChannelModel(modelId: string): Promise<boolean> {
  return (
    isHcnsecFreeModel(modelId) ||
    isSiliconFlowModel(modelId) ||
    (await isKmszModel(modelId)) ||
    (await isOpenRouterModel(modelId))
  );
}

/**
 * 为免费模型挑选最多 2 个回退候选：优先硅基流动与 OpenRouter（实测响应快），
 * 其次 DemorApi，最后才试幻城免费；绝不回退到幻城付费模型。
 * excludeHosts 可排除本次请求中已经超时/故障的上游，避免在挂掉的家门口反复等。
 */
export async function fallbackModelIdsFor(
  selectedModel: string,
  options: { excludeHosts?: Set<string>; attempted?: Set<string> } = {},
): Promise<string[]> {
  if (!(await isFreeChannelModel(selectedModel))) return [];
  const excludeHosts = options.excludeHosts ?? new Set<string>();
  const attempted = options.attempted ?? new Set<string>([selectedModel]);
  const ordered = [
    ...getAvailableSiliconFlowIds(),
    ...(await getAvailableOpenRouterIds()),
    ...(await getAvailableKmszIds()),
    ...[...HCNSEC_FREE_MODEL_IDS].filter((id) => !isModelTemporarilyUnavailable(id)),
  ];

  const candidates: string[] = [];
  for (const id of ordered) {
    if (attempted.has(id) || candidates.includes(id)) continue;
    try {
      const creds = await upstreamForModel(id);
      if (excludeHosts.has(new URL(creds.baseUrl).host) || isHostUnavailable(creds.baseUrl))
        continue;
    } catch {
      continue;
    }
    candidates.push(id);
    if (candidates.length >= 2) break;
  }
  return candidates;
}

export type UpstreamCredentials = { baseUrl: string; apiKey: string; model: string };

/** 根据模型选择上游；配置缺失时抛错，由调用方转成 SSE 错误。 */
export async function upstreamForModel(modelId: string): Promise<UpstreamCredentials> {
  if (await isOpenRouterModel(modelId)) {
    const { baseUrl, apiKey } = openrouterCredentials();
    if (!apiKey) {
      throw new Error("OpenRouter 未配置（OPENROUTER_API_KEY）");
    }
    return { baseUrl, apiKey, model: `${stripFreeSuffix(modelId)}:free` };
  }

  if (isSiliconFlowModel(modelId)) {
    const { baseUrl, apiKey } = siliconFlowCredentials();
    return { baseUrl, apiKey, model: modelId };
  }

  if (await isKmszModel(modelId)) {
    const { baseUrl, apiKey } = kmszCredentials();
    return { baseUrl, apiKey, model: modelId };
  }

  if (HCNSEC_MODEL_IDS.has(modelId)) {
    const baseUrl = process.env.PAID_API_BASE_URL?.trim().replace(/\/+$/, "");
    const apiKey = process.env.PAID_API_KEY?.trim();
    if (!baseUrl || !apiKey) {
      throw new Error("付费平台未配置（PAID_API_BASE_URL / PAID_API_KEY）");
    }
    return { baseUrl, apiKey, model: modelId };
  }

  throw new Error(`模型 ${modelId} 不在指定上游列表中`);
}
