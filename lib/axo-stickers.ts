/**
 * AxoStickers 表情包元数据：以 Axolotl-Launcher/AxoStickers 仓库的
 * out/stickers.json 为唯一数据源，服务端内存缓存 6 小时。
 * 上游暂时不可用时保留最后一次成功缓存，不向模型注入编造的 id。
 */

export const AXO_STICKERS_RAW_BASE =
  "https://raw.githubusercontent.com/Axolotl-Launcher/AxoStickers/main";
export const AXO_STICKERS_REPO_BASE = "https://github.com/Axolotl-Launcher/AxoStickers/blob/main";

const METADATA_URL = `${AXO_STICKERS_RAW_BASE}/out/stickers.json`;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export type AxoSticker = {
  id: number;
  text: string;
  category: string;
  category_zh?: string;
  gif: string;
  cover?: string;
  summary?: string;
};

let cache: { stickers: AxoSticker[]; expires: number } | null = null;
let inflight: Promise<AxoSticker[]> | null = null;

function encodeRepoPath(path: string): string {
  return path
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

/** 只接受来自元数据、且位于 out/ 下的 gif/png 相对路径，防止路径注入 */
function safeAssetPath(path: unknown, allowedExt: ".gif" | ".png"): string | null {
  if (typeof path !== "string") return null;
  const value = path.trim();
  if (!/^out\/[^\x00-\x1f\\?"'<>|]+(?:\/[^\x00-\x1f\\?"'<>|]+)*\.(gif|png)$/i.test(value)) {
    return null;
  }
  if (value.includes("..")) return null;
  return value.toLowerCase().endsWith(allowedExt) ? value : null;
}

export async function getAxoStickers(): Promise<AxoSticker[]> {
  if (cache && cache.expires > Date.now()) return cache.stickers;
  if (!inflight) {
    inflight = (async () => {
      const res = await fetch(METADATA_URL, {
        headers: { Accept: "application/json", "User-Agent": "EndlessPixel-EPBot/1.0" },
        signal: AbortSignal.timeout(10_000),
        next: { revalidate: 3600 },
      });
      if (!res.ok) throw new Error(`AxoStickers 元数据返回 ${res.status}`);
      const json = (await res.json()) as { stickers?: unknown };
      const rawList = Array.isArray(json?.stickers) ? json.stickers : [];
      const stickers: AxoSticker[] = [];
      for (const item of rawList) {
        if (!item || typeof item !== "object") continue;
        const s = item as Record<string, unknown>;
        if (!Number.isInteger(s.id) || typeof s.text !== "string") continue;
        const gif = safeAssetPath(s.gif, ".gif");
        if (!gif) continue;
        stickers.push({
          id: s.id as number,
          text: s.text.trim(),
          category: typeof s.category === "string" ? s.category : "other",
          category_zh: typeof s.category_zh === "string" ? s.category_zh : undefined,
          gif,
          cover: safeAssetPath(s.cover, ".png") ?? undefined,
          summary: typeof s.summary === "string" ? s.summary : undefined,
        });
      }
      stickers.sort((a, b) => a.id - b.id);
      cache = { stickers, expires: Date.now() + CACHE_TTL_MS };
      return stickers;
    })().finally(() => {
      inflight = null;
    });
  }
  try {
    return await inflight;
  } catch (err) {
    console.warn(
      `[axo-stickers] 元数据获取失败，使用${cache ? "旧缓存" : "空列表"}：${err instanceof Error ? err.message : String(err)}`,
    );
    return cache?.stickers ?? [];
  }
}

export async function getStickerById(id: number): Promise<AxoSticker | undefined> {
  const stickers = await getAxoStickers();
  return stickers.find((s) => s.id === id);
}

/** 返回 raw.githubusercontent.com 上的实际素材地址（路径逐段编码） */
export function buildStickerAssetUrl(
  sticker: AxoSticker,
  kind: "gif" | "cover" = "gif",
): string | null {
  const path = kind === "cover" ? sticker.cover : sticker.gif;
  if (!path) return null;
  return `${AXO_STICKERS_RAW_BASE}/${encodeRepoPath(path)}`;
}

/** GitHub 网页查看地址，作为前端失败时的兜底链接 */
export function buildStickerSourceUrl(sticker: AxoSticker): string {
  return `${AXO_STICKERS_REPO_BASE}/${encodeRepoPath(sticker.gif)}`;
}

/** 注入系统提示词的紧凑清单；按分类分组，只保留模型选 id 所需的最小字段 */
export async function getStickerCatalogLine(): Promise<string> {
  const stickers = await getAxoStickers();
  if (stickers.length === 0) return "";
  const groups = new Map<string, string[]>();
  for (const s of stickers) {
    const key = s.category_zh ? `${s.category_zh}(${s.category})` : s.category;
    const safeText = s.text.replace(/[<>|]/g, "").trim() || "无文字";
    const list = groups.get(key) ?? [];
    list.push(`${s.id}:${safeText}`);
    groups.set(key, list);
  }
  const body = [...groups.entries()]
    .map(([key, items]) => `- ${key}：${items.join(" | ")}`)
    .join("\n");
  return `【可用表情包清单（AxoStickers，共 ${stickers.length} 个）】由你根据对话情绪与语境自行决定是否发送、选哪一个，输出 <widget name="sticker" id="数字" lang="zh-CN|en-US" />；只能使用下列 id，不得编造：\n${body}`;
}
