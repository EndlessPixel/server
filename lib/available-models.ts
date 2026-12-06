/**
 * 本站可用的模型列表。
 *
 * 这里只维护人工指定的模型：不再拉取任何代理的 `/v1/models`，也不再做过滤。
 * `GET /api/ai/models` 与对话白名单都直接使用这份列表。
 */

import { resolveModelChannel, type ModelChannelId } from "@/lib/model-channels";
import { isPaidModel } from "@/lib/paid-upstream";

export type AvailableModel = {
  id: string;
  object?: string;
  created?: number;
  owned_by?: string;
  /** 实际调用的模型渠道 */
  channel: ModelChannelId;
  paid: boolean;
};

const SPECIFIED_MODELS: Omit<AvailableModel, "channel" | "paid">[] = [
  { id: "Qwen3.8-Flash-Next", object: "model", created: 0, owned_by: "qwen" },
  { id: "step-5-preview", object: "model", created: 0, owned_by: "stepfun" },
  { id: "MiniMax-M3.1-Flash", object: "model", created: 0, owned_by: "minimax" },
  { id: "recursive/flint-v1.1:free", object: "model", created: 0, owned_by: "recursive" },
  {
    id: "baidu/ernie-5.5-flash-preview:free",
    object: "model",
    created: 0,
    owned_by: "baidu",
  },
  { id: "particle-ai/particle-1:free", object: "model", created: 0, owned_by: "particle-ai" },
  {
    id: "nvidia/nemotron-3.5-lightning:free",
    object: "model",
    created: 0,
    owned_by: "nvidia",
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    object: "model",
    created: 0,
    owned_by: "nvidia",
  },
];

export const AVAILABLE_MODELS: AvailableModel[] = SPECIFIED_MODELS.map((model) => ({
  ...model,
  paid: isPaidModel(model.id),
  channel: resolveModelChannel(model.id) as ModelChannelId,
}));

export const AVAILABLE_MODEL_IDS = new Set(AVAILABLE_MODELS.map((model) => model.id));

export const DEFAULT_MODEL_ID = "Qwen3.8-Flash-Next";

export async function fetchAvailableModels(): Promise<AvailableModel[]> {
  return AVAILABLE_MODELS;
}

/** 只接受人工指定的模型 ID，杜绝手填 ID 打到其它上游。 */
export async function isModelAllowed(modelId: string): Promise<boolean> {
  return AVAILABLE_MODEL_IDS.has(modelId);
}
