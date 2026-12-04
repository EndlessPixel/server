/**
 * 第二上游（付费平台）的模型路由。
 *
 * 现有模型继续走 `API_BASE_URL`（那台代理同时提供对话/列表/自检/排行）；
 * 少数新模型只在付费平台开通，单独走 `PAID_API_BASE_URL` + `PAID_API_KEY`，
 * 避免为了两个模型把排行榜、健康自检一起迁走（新平台没有 /api/rankings）。
 */

import { upstreamBaseUrl } from "@/lib/upstream";

/** 只在付费平台可用的模型 ID，大小写需与上游 /v1/models 一致 */
export const PAID_MODEL_IDS = new Set(["Qwen3.8-Flash-Next", "step-5-preview"]);

export function isPaidModel(modelId: string): boolean {
  return PAID_MODEL_IDS.has(modelId);
}

export type UpstreamCredentials = { baseUrl: string; apiKey: string };

/** 根据模型选择上游；配置缺失时抛错，由调用方转成 SSE 错误。 */
export function upstreamForModel(modelId: string): UpstreamCredentials {
  if (isPaidModel(modelId)) {
    const baseUrl = process.env.PAID_API_BASE_URL?.trim().replace(/\/+$/, "");
    const apiKey = process.env.PAID_API_KEY?.trim();
    if (!baseUrl || !apiKey) {
      throw new Error("付费平台未配置（PAID_API_BASE_URL / PAID_API_KEY）");
    }
    return { baseUrl, apiKey };
  }

  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("环境变量 API_KEY 未配置");
  return { baseUrl: upstreamBaseUrl(), apiKey };
}
