/**
 * 本站可用的模型列表。
 *
 * 幻城 3 个模型人工指定；OpenRouter 动态从 `/v1/models` 拉取所有 `:free` 模型，
 * 对外 ID 统一去掉 `:free` 后缀。`GET /api/ai/models` 与对话白名单都使用这份列表。
 */

import {
  HCNSEC_MODEL_IDS,
  HCNSEC_PAID_QUOTA_NOTE,
  isOpenRouterModel,
  loadOpenRouterFreeIds,
} from "@/lib/paid-upstream";
import type { ModelChannelId } from "@/lib/model-channels";

export type AvailableModel = {
  id: string;
  object?: string;
  created?: number;
  owned_by?: string;
  /** 实际调用的模型渠道 */
  channel: ModelChannelId;
  paid: boolean;
  /** 付费共享额度提示（仅付费模型有） */
  quotaNote?: string;
};

const HCNSEC_MODELS: AvailableModel[] = [
  { id: "Qwen3.8-Flash-Next", object: "model", created: 0, owned_by: "qwen" },
  { id: "MiniMax-M3.1-Flash", object: "model", created: 0, owned_by: "minimax" },
  {
    id: "DeepSeek-V4.1-Flash",
    object: "model",
    created: 0,
    owned_by: "deepseek",
    quotaNote: HCNSEC_PAID_QUOTA_NOTE,
  },
  {
    id: "glm-5.3-flash",
    object: "model",
    created: 0,
    owned_by: "zhipu",
    quotaNote: HCNSEC_PAID_QUOTA_NOTE,
  },
  {
    id: "step-5",
    object: "model",
    created: 0,
    owned_by: "stepfun",
    quotaNote: HCNSEC_PAID_QUOTA_NOTE,
  },
].map((model) => ({ ...model, channel: "huancheng", paid: true }));

export const DEFAULT_MODEL_ID = "Qwen3.8-Flash-Next";

export async function fetchAvailableModels(): Promise<AvailableModel[]> {
  const freeIds = await loadOpenRouterFreeIds();
  const openrouterModels: AvailableModel[] = freeIds.map((id) => ({
    id,
    object: "model",
    created: 0,
    owned_by: id.split("/")[0] || id,
    channel: "openrouter",
    paid: true,
  }));
  return [...HCNSEC_MODELS, ...openrouterModels];
}

/** 只接受白名单内的模型 ID，杜绝手填 ID 打到其它上游。 */
export async function isModelAllowed(modelId: string): Promise<boolean> {
  return HCNSEC_MODEL_IDS.has(modelId) || (await isOpenRouterModel(modelId));
}
