/**
 * AI 链路健康自检。
 *
 * 用途：AI 对话失败时，告诉玩家「断在哪一层」。
 * 链路：浏览器 → 网站后端 → 指定模型上游（幻城 / OpenRouter）。
 *
 * 各层如何判定：
 * - 浏览器 / 网站后端：能拿到这个接口的响应，本身就证明这两层是通的，恒为 true。
 * - 模型上游：按本次失败的模型选路径，读 `/v1/models`，非 2xx 即不通。
 * - 上游服务：不单独探测，恒为 false。
 *
 * 注意：本接口只负责「探测并如实回报」，不判断该不该展示给玩家 ——
 * 是否展示由客户端根据失败原因是否属于服务端问题决定（403/429 等不展示）。
 */
import { upstreamForModel } from "@/lib/paid-upstream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 单次探测超时：自检不该让玩家在失败提示上再等很久 */
const PROBE_TIMEOUT_MS = 3000;

export async function GET(request: Request) {
  const model = new URL(request.url).searchParams.get("model")?.trim() ?? "";
  let upstreamOk = false;

  try {
    const { baseUrl, apiKey } = await upstreamForModel(model);
    const modelsUrl = baseUrl.endsWith("/v1") ? `${baseUrl}/models` : `${baseUrl}/v1/models`;
    const res = await fetch(modelsUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
    });
    await res.body?.cancel();
    upstreamOk = res.ok;
  } catch {
    upstreamOk = false;
  }

  const layers = [
    { id: "browser", label: "浏览器", ok: true },
    { id: "backend", label: "网站后端", ok: true },
    { id: "proxy", label: "模型上游", ok: upstreamOk },
    { id: "upstream", label: "上游服务", ok: false },
  ];

  return Response.json({ layers });
}
