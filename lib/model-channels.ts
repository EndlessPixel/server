import { HCNSEC_MODEL_IDS, isOpenRouterModel } from "@/lib/paid-upstream";

export type ModelChannelId = "huancheng" | "openrouter";

export const MODEL_CHANNELS: Record<
  ModelChannelId,
  { label: string; short: string; description: string; badgeClass: string; dotClass: string }
> = {
  huancheng: {
    label: "新疆幻城",
    short: "幻城",
    description: "含免费额度与￥1000共享额度付费模型",
    badgeClass: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
    dotClass: "bg-sky-500",
  },
  openrouter: {
    label: "OpenRouter",
    short: "OpenRouter",
    description: "动态免费模型，稳定，响应快",
    badgeClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    dotClass: "bg-amber-500",
  },
};

/** 按模型 ID 判断实际调用的上游渠道；未归类的模型不显示渠道标签。 */
export async function resolveModelChannel(modelId: string): Promise<ModelChannelId | null> {
  if (HCNSEC_MODEL_IDS.has(modelId)) return "huancheng";
  if (await isOpenRouterModel(modelId)) return "openrouter";
  return null;
}
