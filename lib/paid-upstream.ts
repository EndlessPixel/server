/**
 * 付费模型的上游路由。
 *
 * 现有模型继续走 `PAID_API_BASE_URL` / `PAID_API_KEY`（原 hcnsec 平台）；
 * OpenRouter 新增模型走独立的 `OPENROUTER_API_KEY`，避免把老模型一起迁走后失效。
 */

/** 原付费平台专属模型 ID，大小写需与上游 /v1/models 一致 */
export const HCNSEC_MODEL_IDS = new Set([
  "Qwen3.8-Flash-Next",
  "step-5-preview",
  "MiniMax-M3.1-Flash",
]);

/** OpenRouter 上确认可用、且适合客服对话的模型 */
export const OPENROUTER_MODEL_IDS = new Set([
  "recursive/flint-v1.1:free",
  "baidu/ernie-5.5-flash-preview:free",
  "particle-ai/particle-1:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
]);

export const PAID_MODEL_IDS = new Set([...HCNSEC_MODEL_IDS, ...OPENROUTER_MODEL_IDS]);

export function isPaidModel(modelId: string): boolean {
  return PAID_MODEL_IDS.has(modelId);
}

export type UpstreamCredentials = { baseUrl: string; apiKey: string };

/** 根据模型选择上游；配置缺失时抛错，由调用方转成 SSE 错误。 */
export function upstreamForModel(modelId: string): UpstreamCredentials {
  if (OPENROUTER_MODEL_IDS.has(modelId)) {
    const baseUrl =
      process.env.OPENROUTER_API_BASE_URL?.trim().replace(/\/+$/, "") ||
      "https://openrouter.ai/api/v1";
    const apiKey = process.env.OPENROUTER_API_KEY?.trim();
    if (!apiKey) {
      throw new Error("OpenRouter 未配置（OPENROUTER_API_KEY）");
    }
    return { baseUrl, apiKey };
  }

  if (HCNSEC_MODEL_IDS.has(modelId)) {
    const baseUrl = process.env.PAID_API_BASE_URL?.trim().replace(/\/+$/, "");
    const apiKey = process.env.PAID_API_KEY?.trim();
    if (!baseUrl || !apiKey) {
      throw new Error("付费平台未配置（PAID_API_BASE_URL / PAID_API_KEY）");
    }
    return { baseUrl, apiKey };
  }

  throw new Error(`模型 ${modelId} 不在指定上游列表中`);
}
