/**
 * 付费模型的上游路由。
 *
 * 幻城模型继续走 `PAID_API_BASE_URL` / `PAID_API_KEY`（原 hcnsec 平台）；
 * OpenRouter 只取 `/v1/models` 中带 `:free` 后缀的模型，动态获取并缓存。
 * 对外（前端列表与本站 /api/ai/chat 的 model 参数）统一去掉 `:free`，
 * 真正请求 OpenRouter 时再补回 `:free`，让前后端都不出现这个后缀。
 */

/** 幻城免费额度模型 ID，大小写需与上游 /v1/models 一致 */
export const HCNSEC_FREE_MODEL_IDS = new Set(["Qwen3.8-Flash-Next", "MiniMax-M3.1-Flash"]);

/** 幻城付费模型：仅 ￥1000 全站共享额度，需节省使用并走更严格限流 */
export const HCNSEC_PAID_MODEL_IDS = new Set(["DeepSeek-V4.1-Flash", "glm-5.3-flash", "step-5"]);

export const HCNSEC_PAID_QUOTA_NOTE = "仅￥1000全站共享额度，请节省使用";

export const HCNSEC_MODEL_IDS = new Set([...HCNSEC_FREE_MODEL_IDS, ...HCNSEC_PAID_MODEL_IDS]);

export function isHcnsecPaidModel(modelId: string): boolean {
  return HCNSEC_PAID_MODEL_IDS.has(modelId);
}

const OPENROUTER_MODELS_TTL = 5 * 60_000;
let openrouterFreeIds: string[] = [];
let openrouterLoadedAt = 0;
let openrouterLoading: Promise<string[]> | null = null;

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

/** 从 OpenRouter 动态拉取所有 :free 模型，对外 ID 去掉后缀；失败时保留上次缓存 */
export async function loadOpenRouterFreeIds(): Promise<string[]> {
  const now = Date.now();
  if (openrouterLoadedAt && now - openrouterLoadedAt < OPENROUTER_MODELS_TTL) {
    return openrouterFreeIds;
  }
  if (openrouterLoading) return openrouterLoading;

  openrouterLoading = (async () => {
    const { baseUrl, apiKey } = openrouterCredentials();
    if (!apiKey) {
      openrouterLoadedAt = now;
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
      openrouterLoadedAt = Date.now();
    } catch (err) {
      // 已有缓存时继续服务，避免上游抖动导致模型列表突然清空
      if (openrouterFreeIds.length === 0) throw err;
      openrouterLoadedAt = now;
    }
    return openrouterFreeIds;
  })().finally(() => {
    openrouterLoading = null;
  });

  return openrouterLoading;
}

export async function isOpenRouterModel(modelId: string): Promise<boolean> {
  const ids = await loadOpenRouterFreeIds();
  return ids.includes(stripFreeSuffix(modelId));
}

export async function isPaidModel(modelId: string): Promise<boolean> {
  return HCNSEC_MODEL_IDS.has(modelId) || (await isOpenRouterModel(modelId));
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
