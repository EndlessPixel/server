import { fetchAvailableModels } from "@/lib/available-models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 可用模型列表：只返回人工指定的模型，不再依赖任何代理。 */
export async function GET() {
  const models = await fetchAvailableModels();
  return Response.json({ data: models });
}
