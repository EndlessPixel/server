import { NextRequest, NextResponse } from "next/server";
import { buildZuluQuery, pickZuluPackage } from "@/lib/java-zulu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Zulu JDK 元数据代理：浏览器不直连 api.azul.com，避免用户网络/CORS 问题
 * 被误报成「未找到安装包」。服务端缓存 5 分钟，减少上游请求。
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const version = (sp.get("version") ?? "25").trim();
  if (!/^\d{1,3}$/.test(version)) {
    return NextResponse.json(
      { ok: false, error: "无效的 Java 版本号", label: "" },
      { status: 400 },
    );
  }
  const { url, osKey, label, priorities, archKey } = buildZuluQuery({
    os: sp.get("os") ?? "windows",
    version,
    arch: sp.get("arch") ?? "x64",
    pkg: sp.get("pkg") ?? undefined,
  });

  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "EndlessPixel-EPBot/1.0" },
      signal: AbortSignal.timeout(12_000),
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: `Azul API 返回 ${res.status}`, label },
        { status: 502 },
      );
    }
    const json = (await res.json()) as unknown;
    if (!Array.isArray(json)) {
      return NextResponse.json(
        { ok: false, error: "Azul API 返回格式异常", label },
        { status: 502 },
      );
    }
    const pkg = pickZuluPackage(json as Parameters<typeof pickZuluPackage>[0], priorities);
    const fallbackUrl = `https://www.azul.com/downloads/?package=jdk&version=java-${sp.get("version")?.replace(/[^\d]/g, "") || "25"}&os=${osKey}${archKey ? `&architecture=${archKey}` : ""}`;
    return NextResponse.json({
      ok: true,
      label,
      pkg,
      count: json.length,
      fallbackUrl,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error && err.name === "TimeoutError"
            ? "Azul API 响应超时"
            : "无法连接 Azul API",
        label,
      },
      { status: 504 },
    );
  }
}
