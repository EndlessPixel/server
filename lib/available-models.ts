/**
 * 本站可用的模型列表（由 config/ai-channels.json 驱动）。
 *
 * 按配置顺序汇总各渠道：静态渠道取清单，动态渠道取 `/v1/models`，
 * 并剔除实测不可用的条目。`GET /api/ai/models` 与对话白名单都使用这份列表。
 */

import {
  AI_CHANNELS,
  DEFAULT_MODEL_ID as CONFIG_DEFAULT_MODEL_ID,
  getEnabledStaticChannelModels,
  isModelTemporarilyUnavailable,
  loadAvailableChannelModels,
  resolveChannelIdForModel,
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

export const DEFAULT_MODEL_ID = CONFIG_DEFAULT_MODEL_ID;

/** 未手写 ownedBy 时的默认归属：取模型 ID 的 `/` 前缀（无 `/` 用整个 ID） */
function ownedBy(modelId: string): string {
  return modelId.split("/")[0] || modelId;
}

export async function fetchAvailableModels(): Promise<AvailableModel[]> {
  const staticModels: AvailableModel[] = getEnabledStaticChannelModels()
    .filter(({ model }) => !isModelTemporarilyUnavailable(model.id))
    .map(({ channel, model }) => ({
      id: model.id,
      object: "model",
      created: 0,
      owned_by: model.ownedBy || ownedBy(model.id),
      channel: channel.id,
      paid: true,
      ...(model.quotaNote ? { quotaNote: model.quotaNote } : {}),
    }));

  const channelModels = await loadAvailableChannelModels();

  return AI_CHANNELS.flatMap((channel) => {
    if (channel.mode === "static") {
      return staticModels.filter((model) => model.channel === channel.id);
    }
    const ids = channelModels.find((entry) => entry.channel.id === channel.id)?.ids ?? [];
    return ids.map((id) => ({
      id,
      object: "model",
      created: 0,
      owned_by: ownedBy(id),
      channel: channel.id,
      paid: true,
    }));
  });
}

/** 只接受白名单内的模型 ID，杜绝手填 ID 打到其它上游。 */
export async function isModelAllowed(modelId: string): Promise<boolean> {
  return (await resolveChannelIdForModel(modelId)) !== null;
}
