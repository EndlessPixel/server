/**
 * 本站可用的模型列表。
 *
 * 幻城 3 个模型人工指定；OpenRouter 动态从 `/v1/models` 拉取所有 `:free` 模型，
 * 对外 ID 统一去掉 `:free` 后缀。`GET /api/ai/models` 与对话白名单都使用这份列表。
 */

import { HCNSEC_MODEL_IDS, isOpenRouterModel, loadOpenRouterFreeIds } from "@/lib/paid-upstream";
import type { ModelChannelId } from "@/lib/model-channels";

export type AvailableModel = {
  id: string;
  object?: string;
  created?: number;
  owned_by?: string;
  /** 实际调用的模型渠道 */
  channel: ModelChannelId;
  paid: boolean;
};

const HCNSEC_MODELS: AvailableModel[] = [
  { id: "Qwen3.8-Flash-Next", object: "model", created: 0, owned_by: "qwen" },
  { id: "step-5", object: "model", created: 0, owned_by: "stepfun" },
  { id: "MiniMax-M3.1-Flash", object: "model", created: 0, owned_by: "minimax" },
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
