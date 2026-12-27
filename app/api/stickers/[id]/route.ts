import { NextRequest, NextResponse } from "next/server";
import { buildStickerAssetUrl, getStickerById } from "@/lib/axo-stickers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * AxoStickers 图片代理：浏览器经本站 /api/stickers/{id} 取图，
 * 避免直连 raw.githubusercontent.com 在国内不稳定；CDN 缓存 7 天。
 * ?cover=1 取静态封面 PNG，默认取动图 GIF。
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  if (!/^\d{1,3}$/.test(rawId)) {
    return NextResponse.json({ error: "无效的表情包 id" }, { status: 400 });
  }
  const sticker = await getStickerById(Number(rawId));
  if (!sticker) {
    return NextResponse.json({ error: "未找到对应的表情包" }, { status: 404 });
  }
  const cover = request.nextUrl.searchParams.get("cover") === "1";
  const upstreamUrl = buildStickerAssetUrl(sticker, cover ? "cover" : "gif");
  if (!upstreamUrl) {
    return NextResponse.json({ error: "表情包素材路径无效" }, { status: 502 });
  }

  try {
    const res = await fetch(upstreamUrl, {
      headers: { "User-Agent": "EndlessPixel-EPBot/1.0" },
      signal: AbortSignal.timeout(15_000),
      next: { revalidate: 86_400 },
    });
    if (!res.ok) {
      return NextResponse.json({ error: `表情包上游返回 ${res.status}` }, { status: 502 });
    }
    return new NextResponse(res.body, {
      status: 200,
      headers: {
        "Content-Type": cover ? "image/png" : "image/gif",
        "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    console.warn(
      `[axo-stickers] 图片 ${rawId} 获取失败：${err instanceof Error ? err.message : String(err)}`,
    );
    return NextResponse.json({ error: "表情包加载超时" }, { status: 504 });
  }
}
