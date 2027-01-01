/**
 * 本站可用的模型列表。
 *
 * 幻城 5 个模型人工指定；硅基流动 0 元模型人工维护清单（仅配置 Key 时启用）；
 * V36、2048 中转与 OpenRouter 动态从 `/v1/models` 拉取并剔除实测不可用的条目。
 * 对外 ID 统一去掉 `:free` 后缀。`GET /api/ai/models` 与对话白名单都使用这份列表。
 */

import {
  HCNSEC_MODEL_IDS,
  HCNSEC_PAID_QUOTA_NOTE,
  getAvailableV36Ids,
  getAvailableFree2048Ids,
  getAvailableOpenRouterIds,
  getAvailableSiliconFlowIds,
  isV36Model,
  isFree2048Model,
  isOpenRouterModel,
  isSiliconFlowModel,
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

function toModels(ids: string[], channel: ModelChannelId): AvailableModel[] {
  return ids.map((id) => ({
    id,
    object: "model",
    created: 0,
    owned_by: id.split("/")[0] || id,
    channel,
    paid: true,
  }));
}

async function safeCall<T>(name: string, fallback: T, load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (err) {
    console.warn(`[models] ${name} 降级：${err instanceof Error ? err.message : String(err)}`);
    return fallback;
  }
}

export async function fetchAvailableModels(): Promise<AvailableModel[]> {
  const [v36Ids, free2048Ids, openrouterIds] = await Promise.all([
    safeCall("V36 模型列表", [], getAvailableV36Ids),
    safeCall("2048 模型列表", [], getAvailableFree2048Ids),
    safeCall("OpenRouter 模型列表", [], getAvailableOpenRouterIds),
  ]);
  return [
    ...HCNSEC_MODELS,
    ...toModels(getAvailableSiliconFlowIds(), "siliconflow"),
    ...toModels(v36Ids, "v36"),
    ...toModels(free2048Ids, "free2048"),
    ...toModels(openrouterIds, "openrouter"),
  ];
}

/** 只接受白名单内的模型 ID，杜绝手填 ID 打到其它上游。 */
export async function isModelAllowed(modelId: string): Promise<boolean> {
  if (HCNSEC_MODEL_IDS.has(modelId) || isSiliconFlowModel(modelId)) return true;
  const [v36Ok, free2048Ok, openrouterOk] = await Promise.all([
    safeCall("V36 模型校验", false, () => isV36Model(modelId)),
    safeCall("2048 模型校验", false, () => isFree2048Model(modelId)),
    safeCall("OpenRouter 模型校验", false, () => isOpenRouterModel(modelId)),
  ]);
  return v36Ok || free2048Ok || openrouterOk;
}
