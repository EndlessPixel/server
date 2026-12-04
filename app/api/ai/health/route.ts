/**
 * AI 链路健康自检。
 *
 * 用途：AI 对话失败时，告诉玩家「断在哪一层」。
 * 链路：浏览器 → 网站后端 → 代理服务器（或付费平台）→ 上游服务
 *
 * 各层如何判定：
 * - 浏览器 / 网站后端：能拿到这个接口的响应，本身就证明这两层是通的，恒为 true。
 * - 代理层：按本次失败的模型选路径 —— 普通模型打 `${API_BASE_URL}/ping`，
 *   付费模型打 `${PAID_API_BASE_URL}/v1/models`（带 Bearer key）。非 2xx 即不通。
 * - 上游服务：**不单独探测**。走到这个接口说明本次对话已经失败了：下面那层
 *   只要不通，上游必然不可达；它通的时候，错误只可能出在上游。所以恒为 false。
 *
 * 注意：本接口只负责「探测并如实回报」，不判断该不该展示给玩家 ——
 * 是否展示由客户端根据失败原因是否属于服务端问题决定（403/429 等不展示）。
 */
import { isPaidModel, upstreamForModel } from "@/lib/paid-upstream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 单次探测超时：自检不该让玩家在失败提示上再等很久 */
const PROBE_TIMEOUT_MS = 3000;

export async function GET(request: Request) {
  const model = new URL(request.url).searchParams.get("model")?.trim() ?? "";
  const paid = isPaidModel(model);
  let proxyOk = false;

  try {
    const { baseUrl, apiKey } = upstreamForModel(model);
    const res = await fetch(`${baseUrl}${paid ? "/v1/models" : "/ping"}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      headers: paid ? { Authorization: `Bearer ${apiKey}`, Accept: "application/json" } : undefined,
    });
    await res.body?.cancel();
    proxyOk = res.ok;
  } catch {
    proxyOk = false;
  }

  const layers = [
    { id: "browser", label: "浏览器", ok: true },
    { id: "backend", label: "网站后端", ok: true },
    { id: "proxy", label: paid ? "付费平台" : "代理服务器", ok: proxyOk },
    { id: "upstream", label: "上游服务", ok: false },
  ];

  return Response.json({ layers });
}
