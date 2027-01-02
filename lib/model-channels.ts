import { AI_CHANNELS, resolveChannelIdForModel } from "@/lib/paid-upstream";

export type ModelChannelId = string;

export type ModelChannelMeta = {
  label: string;
  short: string;
  description: string;
  badgeClass: string;
  dotClass: string;
};

/** 渠道展示信息（来自 config/ai-channels.json） */
export const MODEL_CHANNELS: Record<ModelChannelId, ModelChannelMeta> = Object.fromEntries(
  AI_CHANNELS.map((channel) => [
    channel.id,
    {
      label: channel.label,
      short: channel.short,
      description: channel.description,
      badgeClass: channel.badgeClass,
      dotClass: channel.dotClass,
    },
  ]),
);

/** 模型面板里的渠道分组顺序，与配置中的 channels 顺序一致 */
export const MODEL_CHANNEL_IDS: ModelChannelId[] = AI_CHANNELS.map((channel) => channel.id);

/** 按模型 ID 判断实际调用的上游渠道；未归类的模型不显示渠道标签。 */
export async function resolveModelChannel(modelId: string): Promise<ModelChannelId | null> {
  return resolveChannelIdForModel(modelId);
}
