import {
  HCNSEC_MODEL_IDS,
  isV36Model,
  isFree2048Model,
  isOpenRouterModel,
  isSiliconFlowModel,
} from "@/lib/paid-upstream";

export type ModelChannelId =
  | "huancheng"
  | "siliconflow"
  | "v36"
  | "free2048"
  | "openrouter";

export const MODEL_CHANNELS: Record<
  ModelChannelId,
  { label: string; short: string; description: string; badgeClass: string; dotClass: string }
> = {
  huancheng: {
    label: "新疆幻城",
    short: "新疆幻城",
    description: "含免费额度与￥1000共享额度付费模型",
    badgeClass: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
    dotClass: "bg-sky-500",
  },
  siliconflow: {
    label: "硅基流动",
    short: "硅基流动",
    description: "0 元模型，国内直连，稳定备用线路",
    badgeClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    dotClass: "bg-emerald-500",
  },
  v36: {
    label: "V36 Free",
    short: "V36 Free",
    description: "公益免费中转，动态获取可用模型",
    badgeClass: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
    dotClass: "bg-rose-500",
  },
  free2048: {
    label: "2048 Free",
    short: "2048 Free",
    description: "免费中转，动态获取可用模型",
    badgeClass: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
    dotClass: "bg-violet-500",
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
  if (isSiliconFlowModel(modelId)) return "siliconflow";
  if (await isV36Model(modelId)) return "v36";
  if (await isFree2048Model(modelId)) return "free2048";
  if (await isOpenRouterModel(modelId)) return "openrouter";
  return null;
}
