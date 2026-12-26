/**
 * Azul Zulu 可下载 Java 主版本清单（服务端缓存 1 小时）。
 *
 * Azul 没有独立的 /versions 接口，这里从 zulu/packages 元数据推导主版本，
 * 注入到 AI 系统提示中，避免 AI 按硬编码示例猜测版本号。
 */

import { AZUL_PACKAGES_API } from "@/lib/java-zulu";

const CACHE_TTL_MS = 60 * 60_000;
const RETRY_TTL_MS = 60_000;
const FALLBACK_VERSIONS = [8, 11, 17, 21, 25];

let cached: { versions: number[]; until: number } | null = null;
let loading: Promise<number[]> | null = null;

export async function getZuluMajorVersions(): Promise<number[]> {
  const now = Date.now();
  if (cached && cached.until > now) return cached.versions;
  if (loading) return loading;

  loading = (async () => {
    try {
      const params = new URLSearchParams({
        java_package_type: "jdk",
        release_status: "ga",
        availability_types: "ca",
        latest: "true",
        page_size: "1000",
        include_fields: "java_version",
      });
      const res = await fetch(`${AZUL_PACKAGES_API}?${params}`, {
        headers: { Accept: "application/json", "User-Agent": "EndlessPixel-EPBot/1.0" },
        signal: AbortSignal.timeout(4000),
        next: { revalidate: 3600 },
      });
      if (!res.ok) throw new Error(`Azul API 返回 ${res.status}`);
      const json = (await res.json()) as unknown;
      if (!Array.isArray(json)) throw new Error("Azul API 返回格式异常");
      const versions = [
        ...new Set(
          (json as Array<{ java_version?: unknown }>)
            .map((p) => (Array.isArray(p?.java_version) ? p.java_version[0] : 0))
            .filter((v): v is number => Number.isInteger(v) && v >= 8 && v <= 99),
        ),
      ].sort((a, b) => a - b);
      if (versions.length === 0) throw new Error("Azul API 未返回版本");
      cached = { versions, until: Date.now() + CACHE_TTL_MS };
    } catch (err) {
      console.warn(
        `[zulu-versions] 获取失败，使用内置版本清单：${err instanceof Error ? err.message : String(err)}`,
      );
      cached = { versions: FALLBACK_VERSIONS, until: Date.now() + RETRY_TTL_MS };
    }
    return cached.versions;
  })().finally(() => {
    loading = null;
  });

  return loading;
}
