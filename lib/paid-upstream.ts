/**
 * 模型上游路由（配置驱动）。
 *
 * 渠道定义在 config/ai-channels.json：新增/调整渠道只需改 JSON + 对应环境变量，
 * 不需要改本文件。密钥只通过各渠道 apiKeyEnv 指定的环境变量提供，不写入仓库。
 *
 * - static：固定模型清单，可在模型上标注 sharedQuota（付费共享额度）、
 *   rpmQuota（429 属 RPM 配额，不临时拉黑）、quotaNote（额度提示）与 ownedBy。
 * - dynamic：从 `${baseUrl}/v1/models` 动态拉取（5 分钟缓存），
 *   支持 ignoreModels 剔除实测不可用模型，以及 OpenRouter 的 onlyFreeSuffix / stripFreeSuffix。
 * - 未配置 apiKey 的渠道（除非 alwaysEnabled）不展示、不参与匹配。
 */

import rawConfig from "@/config/ai-channels.json";

export type StaticModelConfig = {
  id: string;
  ownedBy?: string;
  quotaNote?: string;
  sharedQuota?: boolean;
  rpmQuota?: boolean;
};

export type AiChannelConfig = {
  id: string;
  label: string;
  short: string;
  description: string;
  badgeClass: string;
  dotClass: string;
  apiKeyEnv: string;
  baseUrlEnv: string;
  defaultBaseUrl?: string;
  alwaysEnabled?: boolean;
  mode: "static" | "dynamic";
  models?: StaticModelConfig[];
  ignoreModels?: string[];
  onlyFreeSuffix?: boolean;
  stripFreeSuffix?: boolean;
};

type AiChannelsConfig = {
  defaultModel: string;
  fallbackOrder: string[];
  channels: AiChannelConfig[];
};

const CONFIG = rawConfig as unknown as AiChannelsConfig;

export const AI_CHANNELS: AiChannelConfig[] = CONFIG.channels;
export const AI_CHANNEL_IDS: string[] = CONFIG.channels.map((channel) => channel.id);
export const DEFAULT_MODEL_ID = CONFIG.defaultModel;

const channelById = new Map(AI_CHANNELS.map((channel) => [channel.id, channel]));

const DYNAMIC_MODELS_TTL = 5 * 60_000;
/** 上游 /models 抖动时不要每次请求都重试，30 秒后再探测一次 */
const DYNAMIC_MODELS_RETRY_TTL = 30_000;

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

function channelApiKey(channel: AiChannelConfig): string {
  return process.env[channel.apiKeyEnv]?.trim() || "";
}

function channelBaseUrl(channel: AiChannelConfig): string {
  const fromEnv = process.env[channel.baseUrlEnv]?.trim().replace(/\/+$/, "");
  const fallback = channel.defaultBaseUrl?.trim().replace(/\/+$/, "") ?? "";
  return fromEnv || fallback;
}

function isChannelEnabled(channel: AiChannelConfig): boolean {
  return Boolean(channel.alwaysEnabled || channelApiKey(channel));
}

function staticModels(channel: AiChannelConfig): StaticModelConfig[] {
  return channel.mode === "static" ? (channel.models ?? []) : [];
}

function findStaticModel(
  modelId: string,
): { channel: AiChannelConfig; model: StaticModelConfig } | null {
  for (const channel of AI_CHANNELS) {
    if (channel.mode !== "static") continue;
    const model = staticModels(channel).find((m) => m.id === modelId);
    if (model) return { channel, model };
  }
  return null;
}

/** 付费共享额度模型：更严格限流、30s 超时、不参与自动回退 */
export function isSharedQuotaModel(modelId: string): boolean {
  return Boolean(findStaticModel(modelId)?.model.sharedQuota);
}

/** 429 属 RPM 配额、不应临时拉黑的模型（如幻城免费模型） */
export function isRpmQuotaModel(modelId: string): boolean {
  return Boolean(findStaticModel(modelId)?.model.rpmQuota);
}

type DynamicState = {
  ids: string[];
  refreshAt: number;
  loading: Promise<string[]> | null;
};

const dynamicStates = new Map<string, DynamicState>();

function dynamicState(channelId: string): DynamicState {
  let state = dynamicStates.get(channelId);
  if (!state) {
    state = { ids: [], refreshAt: 0, loading: null };
    dynamicStates.set(channelId, state);
  }
  return state;
}

/** 拉取渠道模型 ID（静态清单或动态 `/v1/models`）；失败时保留上次缓存并降级为空列表 */
async function loadChannelModelIds(channel: AiChannelConfig): Promise<string[]> {
  if (!isChannelEnabled(channel)) return [];
  if (channel.mode === "static") return staticModels(channel).map((m) => m.id);

  const state = dynamicState(channel.id);
  const now = Date.now();
  if (now < state.refreshAt) return state.ids;
  if (state.loading) return state.loading;

  state.loading = (async () => {
    const baseUrl = channelBaseUrl(channel);
    const apiKey = channelApiKey(channel);
    // 未配置 Key 的动态渠道不启用；配置后等缓存过期再探测（DYNAMIC_MODELS_TTL）
    if (!apiKey || !baseUrl) {
      state.refreshAt = now + DYNAMIC_MODELS_TTL;
      return state.ids;
    }
    try {
      const modelsUrl = baseUrl.endsWith("/v1") ? `${baseUrl}/models` : `${baseUrl}/v1/models`;
      const res = await fetch(modelsUrl, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`${channel.label} /models 返回 ${res.status}`);
      const json = (await res.json()) as { data?: Array<{ id?: unknown }> };
      const list = Array.isArray(json?.data) ? json.data : [];
      const ignore = new Set(channel.ignoreModels ?? []);
      let ids = list
        .map((m) => m?.id)
        .filter((id): id is string => typeof id === "string" && !ignore.has(id));
      if (channel.onlyFreeSuffix) ids = ids.filter((id) => id.endsWith(":free"));
      if (channel.stripFreeSuffix) ids = ids.map(stripFreeSuffix);
      state.ids = ids;
      state.refreshAt = Date.now() + DYNAMIC_MODELS_TTL;
    } catch (err) {
      console.warn(
        `[models] ${channel.label} 模型列表加载失败：${err instanceof Error ? err.message : String(err)}`,
      );
      state.refreshAt = Date.now() + DYNAMIC_MODELS_RETRY_TTL;
    }
    return state.ids;
  })().finally(() => {
    state.loading = null;
  });

  return state.loading;
}

type ModelMatch = { channel: AiChannelConfig; model?: StaticModelConfig };

async function matchChannel(modelId: string): Promise<ModelMatch | null> {
  for (const channel of AI_CHANNELS) {
    if (!isChannelEnabled(channel)) continue;
    if (channel.mode === "static") {
      const model = staticModels(channel).find((m) => m.id === modelId);
      if (model) return { channel, model };
    } else {
      const ids = await loadChannelModelIds(channel);
      if (ids.includes(modelId)) return { channel };
    }
  }
  return null;
}

export async function resolveChannelIdForModel(modelId: string): Promise<string | null> {
  return (await matchChannel(modelId))?.channel.id ?? null;
}

/** 已启用静态渠道的模型（供模型列表使用） */
export function getEnabledStaticChannelModels(): Array<{
  channel: AiChannelConfig;
  model: StaticModelConfig;
}> {
  const result: Array<{ channel: AiChannelConfig; model: StaticModelConfig }> = [];
  for (const channel of AI_CHANNELS) {
    if (channel.mode !== "static" || !isChannelEnabled(channel)) continue;
    for (const model of staticModels(channel)) result.push({ channel, model });
  }
  return result;
}

/** 按配置顺序返回各渠道当前可用的模型 ID（已过滤临时拉黑的模型） */
export async function loadAvailableChannelModels(): Promise<
  Array<{ channel: AiChannelConfig; ids: string[] }>
> {
  return Promise.all(
    AI_CHANNELS.map(async (channel) => {
      const ids = await loadChannelModelIds(channel);
      return {
        channel,
        ids: ids.filter((id) => !isModelTemporarilyUnavailable(id)),
      };
    }),
  );
}

export async function isFreeChannelModel(modelId: string): Promise<boolean> {
  const match = await matchChannel(modelId);
  return Boolean(match) && !isSharedQuotaModel(modelId);
}

const MAX_FALLBACK_CANDIDATES = 2;

/**
 * 为免费模型挑选最多 2 个回退候选：按配置的 fallbackOrder 依次挑选，
 * 共享额度付费模型永不作为回退候选。
 * excludeHosts 可排除本次请求中已经超时/故障的上游，避免在挂掉的家门口反复等。
 */
export async function fallbackModelIdsFor(
  selectedModel: string,
  options: { excludeHosts?: Set<string>; attempted?: Set<string> } = {},
): Promise<string[]> {
  if (!(await isFreeChannelModel(selectedModel))) return [];
  const excludeHosts = options.excludeHosts ?? new Set<string>();
  const attempted = options.attempted ?? new Set<string>([selectedModel]);

  const candidates: string[] = [];
  for (const channelId of CONFIG.fallbackOrder) {
    if (candidates.length >= MAX_FALLBACK_CANDIDATES) break;
    const channel = channelById.get(channelId);
    if (!channel || !isChannelEnabled(channel)) continue;
    const ids = (await loadChannelModelIds(channel)).filter(
      (id) => !isModelTemporarilyUnavailable(id) && !isSharedQuotaModel(id),
    );
    for (const id of ids) {
      if (candidates.length >= MAX_FALLBACK_CANDIDATES) break;
      if (attempted.has(id) || candidates.includes(id)) continue;
      try {
        const creds = await upstreamForModel(id);
        if (excludeHosts.has(new URL(creds.baseUrl).host) || isHostUnavailable(creds.baseUrl))
          continue;
      } catch {
        continue;
      }
      candidates.push(id);
    }
  }
  return candidates;
}

export type UpstreamCredentials = { baseUrl: string; apiKey: string; model: string };

/** 根据模型选择上游；配置缺失时抛错，由调用方转成 SSE 错误。 */
export async function upstreamForModel(modelId: string): Promise<UpstreamCredentials> {
  const match = await matchChannel(modelId);
  if (!match) throw new Error(`模型 ${modelId} 不在指定上游列表中`);
  const { channel } = match;
  const baseUrl = channelBaseUrl(channel);
  const apiKey = channelApiKey(channel);
  if (!baseUrl || !apiKey) {
    throw new Error(`${channel.label} 未配置（${channel.baseUrlEnv} / ${channel.apiKeyEnv}）`);
  }
  const model = channel.onlyFreeSuffix ? `${stripFreeSuffix(modelId)}:free` : modelId;
  return { baseUrl, apiKey, model };
}
