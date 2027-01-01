"use client";

import React, { Suspense, useState, useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import {
  UserIcon,
  ShieldIcon,
  LogOutIcon,
  Loader2Icon,
  BanIcon,
  PackageIcon,
  DatabaseIcon,
  InfoIcon,
  BarChart3Icon,
  TrophyIcon,
} from "lucide-react";
import { getEnchantmentDisplayName } from "@/lib/enchantments";
import { getItemDisplayName, getEntityDisplayName } from "@/lib/items";
import SkinViewer from "@/components/skin-viewer";
import { GithubIcon } from "@/components/icons";
import { AiDataConsent } from "@/components/ai-data-consent";
import { Button } from "@/components/ui/button";
import { ProfileSkeleton } from "@/components/ui/skeleton-templates";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  ACHIEVEMENT_TRANSLATION_CREDITS,
  loadAchievementTranslations,
  translateAchievement,
  type TranslationSource,
} from "@/lib/achievement-translations";

/* ---------- 全站统一的视觉令牌 ---------- */
const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";
const PANEL_CARD = "rounded-2xl border border-foreground/10 bg-card p-6 shadow-sm";
const CHIP =
  "rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground";
const SEGMENT_BAR = "flex flex-wrap gap-1.5 rounded-2xl bg-secondary/50 p-1.5";
const SEGMENT_ITEM =
  "rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none";
const SEGMENT_ACTIVE = "bg-card text-foreground shadow-sm";
const SEGMENT_IDLE = "text-muted-foreground hover:text-foreground hover:bg-secondary/60";

/** 个人中心标签页（通过 ?tab=xxx 同步到地址栏，可刷新、可分享、可前进后退） */
const PROFILE_TABS = ["info", "inventory", "ender", "stats", "achievements", "github"] as const;
type ProfileTab = (typeof PROFILE_TABS)[number];

/* ---------- 类型定义 ---------- */
interface InventoryItem {
  id: string;
  Count?: number;
  count?: number;
  Slot?: number;
  tag?: {
    Damage?: number;
    Enchantments?: Array<{ id: string; lvl: number }>;
    display?: {
      Name?: string;
      Lore?: string[];
    };
  };
  components?: {
    "minecraft:damage"?: number;
    "minecraft:enchantments"?: Record<string, number>;
    "minecraft:lore"?: any[];
    "minecraft:custom_name"?: string | Record<string, any>;
    "minecraft:profile"?: any;
    "minecraft:custom_data"?: any;
    [key: string]: any;
  };
}

interface UserInfo {
  name: string;
  uuid: string;
  ip: string;
  ipLocation: string;
  createdAt: string;
  lastActive: string;
  ban: boolean;
  qq: { uuid: string; name: string } | null;
  inventory: InventoryItem[];
  enderItems: InventoryItem[];
  stats?: { stats?: Record<string, Record<string, number>>; DataVersion?: number } | null;
  advancements?: Record<string, { criteria: any; done: boolean }> | null;
  nbt?: any;
}

/* ---------- 工具函数 ---------- */
const formatTime = (timeStr: string) => {
  try {
    return new Date(timeStr).toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return timeStr;
  }
};

const getRelativeTime = (timeStr: string) => {
  try {
    const diff = Date.now() - new Date(timeStr).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "刚刚";
    if (m < 60) return `${m} 分钟前`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} 小时前`;
    const d = Math.floor(h / 24);
    if (d < 30) return `${d} 天前`;
    const mo = Math.floor(d / 30);
    if (mo < 12) return `${mo} 个月前`;
    return `${Math.floor(mo / 12)} 年前`;
  } catch {
    return timeStr;
  }
};

const getDaysSince = (timeStr: string) => {
  try {
    return Math.floor((Date.now() - new Date(timeStr).getTime()) / 86400000);
  } catch {
    return 0;
  }
};

const xpTotal = (level: number): number => {
  if (level <= 16) {
    return Math.round(level * level + 6 * level);
  }
  if (level <= 31) {
    return Math.round(2.5 * level * level - 40.5 * level + 360);
  }
  return Math.round(4.5 * level * level - 162.5 * level + 2220);
};

const getLevelByTotalExp = (totalExp: number): number => {
  // 使用二分查找以支持非常大的 totalExp，避免线性增长和固定上限
  const maxLevel = 100000; // 安全上限，足以覆盖极大经验值
  let low = 0;
  let high = maxLevel;
  while (low < high) {
    const mid = Math.floor((low + high + 1) / 2);
    const required = xpTotal(mid);
    if (required <= totalExp) low = mid;
    else high = mid - 1;
  }
  return low;
};

const findKeyRec = (obj: any, key: string, depth = 4): any => {
  if (!obj || depth < 0) return undefined;
  if (typeof obj !== "object") return undefined;
  if (Object.prototype.hasOwnProperty.call(obj, key)) return obj[key];
  for (const val of Object.values(obj)) {
    const res = findKeyRec(val, key, depth - 1);
    if (res !== undefined) return res;
  }
  return undefined;
};

const extractTotalExpFromNbt = (nbt: any): number | undefined => {
  if (!nbt) return undefined;
  // 尝试常见路径
  let candidate: any = findKeyRec(nbt, "newTotalExp", 5);
  if (candidate === undefined) {
    // 有些服务会把 nbt 字符串化，尝试解析一次
    if (typeof nbt === "string") {
      try {
        const parsed = JSON.parse(nbt);
        candidate = findKeyRec(parsed, "newTotalExp", 5);
      } catch {
        // ignore
      }
    }
  }

  if (candidate === undefined || candidate === null) return undefined;

  if (typeof candidate === "number") return candidate;
  if (typeof candidate === "string") {
    // 尝试直接转换数字或 JSON 字符串
    const trimmed = candidate.trim();
    if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === "number") return parsed;
      const nested = findKeyRec(parsed, "newTotalExp", 3);
      if (typeof nested === "number") return nested;
      if (typeof nested === "string" && /^-?\d+$/.test(nested)) return Number(nested);
    } catch {
      // ignore
    }
    return undefined;
  }

  // 其他结构（例如 {value: '123'}）
  if (typeof candidate === "object") {
    const v = candidate.value ?? candidate.Value ?? candidate.v;
    if (typeof v === "number") return v;
    if (typeof v === "string" && /^-?\d+$/.test(v.trim())) return Number(v.trim());
  }
  return undefined;
};

const formatNumber = (n: number): string => {
  try {
    return new Intl.NumberFormat("zh-CN").format(n);
  } catch {
    return String(n);
  }
};

const parseMinecraftText = (text: any): string => {
  const normalizeTextObject = (obj: any): string => {
    if (!obj || typeof obj !== "object") return "";
    if (Array.isArray(obj)) return obj.map(normalizeTextObject).join("");
    const keys = Object.keys(obj);
    if (keys.length === 0) return "";
    if (keys.length === 1 && keys[0] === "" && obj[""] === "") return "";
    let result = "";
    if (typeof obj.text === "string") result += obj.text;
    if (Array.isArray(obj.extra)) result += obj.extra.map(normalizeTextObject).join("");
    return result;
  };

  if (typeof text === "string") {
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed === "string") return parsed;
      return normalizeTextObject(parsed) || text.replace(/§./g, "");
    } catch {
      // not json
    }
    return text.replace(/§./g, "");
  }
  if (typeof text === "object" && text !== null) {
    return normalizeTextObject(text);
  }
  return String(text);
};

const getColorFromMinecraft = (color: string | undefined): string | undefined => {
  if (!color) return undefined;
  const normalized = color.replace("-", "_").toLowerCase();
  const colors: Record<string, string> = {
    black: "#000000",
    dark_blue: "#0000AA",
    dark_green: "#00AA00",
    dark_aqua: "#00AAAA",
    dark_red: "#AA0000",
    dark_purple: "#AA00AA",
    gold: "#FFAA00",
    gray: "#AAAAAA",
    dark_gray: "#555555",
    blue: "#5555FF",
    green: "#55FF55",
    aqua: "#55FFFF",
    red: "#FF5555",
    light_purple: "#FF55FF",
    yellow: "#FFFF55",
    white: "#FFFFFF",
    orange: "#FFAA00",
  };
  return colors[normalized] ?? color;
};

const getMinecraftStyle = (obj: any): React.CSSProperties => {
  const style: React.CSSProperties = {};
  if (!obj || typeof obj !== "object") return style;
  if (obj.bold) style.fontWeight = "bold";
  if (obj.italic) style.fontStyle = "italic";
  const decorations: string[] = [];
  if (obj.underlined) decorations.push("underline");
  if (obj.strikethrough) decorations.push("line-through");
  if (decorations.length) style.textDecoration = decorations.join(" ");
  if (obj.color) style.color = getColorFromMinecraft(obj.color);
  if (obj.obfuscated) style.letterSpacing = "0.05em";
  return style;
};

const renderMinecraftText = (text: any): ReactNode => {
  if (text === null || text === undefined) return "";
  if (typeof text === "string") {
    return text.replace(/§./g, "");
  }
  if (Array.isArray(text)) {
    return text.map((item, index) => (
      <React.Fragment key={`mc-array-${index}`}>{renderMinecraftText(item)}</React.Fragment>
    ));
  }
  if (typeof text === "object") {
    if (Object.keys(text).length === 1 && text[""] === "") return "";
    const children: ReactNode[] = [];
    if (typeof text.text === "string") {
      children.push(text.text.replace(/§./g, ""));
    }
    if (Array.isArray(text.extra)) {
      text.extra.forEach((extra: any, index: number) => {
        children.push(
          <React.Fragment key={`mc-extra-${index}`}>{renderMinecraftText(extra)}</React.Fragment>,
        );
      });
    }
    const content = children.length === 1 ? children[0] : children;
    const style = getMinecraftStyle(text);
    if (Object.keys(style).length === 0) return content;
    return <span style={style}>{content}</span>;
  }
  return String(text);
};

const getDisplayItemName = (item: InventoryItem): string => {
  const rawName = item.tag?.display?.Name ?? item.components?.["minecraft:custom_name"];
  if (rawName) return parseMinecraftText(rawName).replace(/§./g, "");
  return getItemDisplayName(item.id);
};

// 部分物品（如 enchanted_golden_apple）在资源包中没有独立贴图，
// 它们是基础物品（golden_apple）的附魔特效覆盖层版本，需回退到基础物品贴图。
const stripEnchantedPrefix = (id: string): string =>
  id.startsWith("enchanted_") ? id.slice("enchanted_".length) : id;

/**
 * 物品图标统一走渲染 API —— 它会按游戏模型渲染出 3D 图标，
 * 方块物品也有（原版资源包里 item/stone.png 这类文件根本不存在，
 * 要靠 block/ 下各面贴图拼装，而每种方块的拼法都不一样）。
 * 用现成渲染服务省掉整套适配器，也顺带覆盖 26.2/26.3 的新方块。
 */
const getDefaultItemImageUrl = (itemId: string): string => {
  const id = stripEnchantedPrefix(itemId.replace("minecraft:", ""));
  return `https://api.minecraftitems.xyz/api/item/${encodeURIComponent(id)}`;
};

/** 渲染 API 失败时的兜底：26.3 原版贴图（普通物品可用，方块会 404） */
const getLegacyItemImageUrl = (itemId: string): string => {
  const id = stripEnchantedPrefix(itemId.replace("minecraft:", ""));
  return `https://assets.mcasset.cloud/26.3/assets/minecraft/textures/item/${id}.png`;
};

const getPlayerHeadTextureUrl = (item: InventoryItem): string | undefined => {
  const profile = item.components?.["minecraft:profile"];
  if (!profile || typeof profile !== "object" || !Array.isArray(profile.properties))
    return undefined;

  const textureProperty = profile.properties.find(
    (prop: { name?: string; value?: string }) => prop.name === "textures",
  );
  if (!textureProperty || typeof textureProperty.value !== "string") return undefined;

  // 安全解码 base64，客户端使用 atob，防止无效数据抛出
  let decodedStr = "";
  try {
    decodedStr =
      typeof window !== "undefined" && typeof atob === "function"
        ? atob(textureProperty.value)
        : Buffer.from(textureProperty.value, "base64").toString("utf8");
  } catch {
    return undefined;
  }

  let decoded: { textures?: Record<string, unknown> } | null = null;
  try {
    decoded = JSON.parse(decodedStr);
  } catch {
    return undefined;
  }

  const textures = decoded?.textures;
  if (!textures || typeof textures !== "object") return undefined;
  const skin = textures.SKIN;
  const candidates = skin ? [skin] : Object.values(textures);
  for (const texture of candidates) {
    if (
      texture &&
      typeof texture === "object" &&
      typeof (texture as { url?: unknown }).url === "string"
    ) {
      return (texture as { url: string }).url.replace(/^http:/, "https:");
    }
  }
  return undefined;
};

const getItemImageUrl = (item: InventoryItem): string => {
  if (item.id === "minecraft:player_head") {
    const customUrl = getPlayerHeadTextureUrl(item);
    if (customUrl) return customUrl;
  }
  return getDefaultItemImageUrl(item.id);
};

/* ---------- 数据标准化 ---------- */
const normalizeInventory = (rawItems: any[]): InventoryItem[] => {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .filter((item) => item && typeof item === "object" && item.id)
    .map((item) => {
      // 如果已经是旧版 tag 格式，直接返回
      if (item.tag) return item;

      const comps = item.components || {};
      const enchantmentsObj = comps["minecraft:enchantments"] || {};
      const enchantments = Object.entries(enchantmentsObj).map(([id, lvl]) => ({ id, lvl }));

      const display: { Name?: string; Lore?: string[] } = {};
      if (comps["minecraft:custom_name"]) display.Name = comps["minecraft:custom_name"];
      if (comps["minecraft:lore"]) display.Lore = comps["minecraft:lore"];

      return {
        id: item.id,
        Count: item.count ?? item.Count ?? 1,
        Slot: item.Slot,
        components: Object.keys(comps).length ? comps : undefined,
        tag: {
          Damage: comps["minecraft:damage"],
          Enchantments: enchantments.length ? enchantments : undefined,
          display: Object.keys(display).length ? display : undefined,
        },
      };
    });
};

/* ---------- 物品详情内容（桌面 tooltip / 手机悬浮窗共用） ---------- */
const ItemDetailsContent = ({
  item,
  showDataComponents,
}: {
  item: InventoryItem;
  showDataComponents?: boolean;
}) => {
  const displayName = getDisplayItemName(item);
  const count = item.Count ?? item.count ?? 1;
  const damage = item.tag?.Damage ?? item.components?.["minecraft:damage"];
  const enchants =
    item.tag?.Enchantments ??
    Object.entries(item.components?.["minecraft:enchantments"] ?? {}).map(([id, lvl]) => ({
      id,
      lvl: Number(lvl),
    }));
  const lore = item.tag?.display?.Lore ?? item.components?.["minecraft:lore"];
  const loreLines = (Array.isArray(lore) ? lore : []).map((line) => renderMinecraftText(line));
  const componentEntries = Object.entries(item.components ?? {}).filter(
    ([, value]) => value !== undefined && value !== null,
  );

  return (
    <div className="space-y-2.5 text-xs text-popover-foreground">
      <div className="font-bold text-foreground">
        {displayName}
        {count > 1 && <span className="ml-1 font-normal text-muted-foreground">×{count}</span>}
      </div>
      {typeof item.Slot === "number" && (
        <div className="text-[10px] text-muted-foreground">槽位：{item.Slot}</div>
      )}
      <div
        className="font-mono text-[10px] leading-tight break-all text-muted-foreground"
        title={item.id}
      >
        {item.id}
      </div>

      {enchants && enchants.length > 0 && (
        <div className="space-y-0.5 text-muted-foreground italic">
          {enchants.map((e) => (
            <div key={e.id} className="text-[11px]">
              {getEnchantmentDisplayName(e.id)} {e.lvl}
            </div>
          ))}
        </div>
      )}

      {damage !== undefined && (
        <div className="text-[10px] text-muted-foreground">耐久损耗：{damage}</div>
      )}

      {loreLines.length > 0 && (
        <div className="space-y-0.5 border-t border-border pt-2 text-[10px] text-muted-foreground/80">
          {loreLines.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      )}

      {showDataComponents && (
        <div className="border-t border-border pt-2">
          <div className="mb-1 flex items-center gap-1 text-[10px] font-medium text-foreground/80">
            <DatabaseIcon className="h-3 w-3" />
            数据组件
          </div>
          {componentEntries.length > 0 ? (
            <pre className="max-h-56 overflow-auto overscroll-contain rounded-md bg-secondary/50 p-2 font-mono text-[10px] leading-relaxed break-all whitespace-pre-wrap text-muted-foreground">
              {JSON.stringify(Object.fromEntries(componentEntries), null, 2)}
            </pre>
          ) : (
            <p className="text-[10px] text-muted-foreground">无数据组件（旧版 NBT 格式）</p>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------- 物品格子组件 ---------- */
const ItemSlot = ({
  item,
  showDataComponents,
  onInspect,
}: {
  item?: InventoryItem;
  showDataComponents?: boolean;
  onInspect?: (item: InventoryItem) => void;
}) => {
  const [imgSrc, setImgSrc] = useState<string | undefined>(undefined);
  const imgStageRef = useRef(0);
  const [tooltip, setTooltip] = useState<{
    left: number;
    top: number;
    below: boolean;
    maxHeight: number;
  } | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (item) setImgSrc(getItemImageUrl(item));
    else setImgSrc(undefined);
    imgStageRef.current = 0;
    setTooltip(null);
  }, [item]);

  useEffect(() => {
    const hideOnScroll = (event: Event) => {
      // 提示框内部（包括数据组件）的滚动不应关闭它。
      if (event.target instanceof Node && tooltipRef.current?.contains(event.target)) return;
      setTooltip(null);
    };
    const hide = () => setTooltip(null);
    window.addEventListener("scroll", hideOnScroll, true);
    window.addEventListener("resize", hide);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      window.removeEventListener("scroll", hideOnScroll, true);
      window.removeEventListener("resize", hide);
    };
  }, []);

  if (!item) {
    return (
      <div className="aspect-square w-full rounded-lg border border-foreground/10 bg-secondary/30" />
    );
  }

  const displayName = getDisplayItemName(item);
  const count = item.Count ?? item.count ?? 1;
  const enchants = item.tag?.Enchantments;

  // 这些物品在资源包中有多帧/方向变体（如盾牌、旗帜、床、箱子等），
  // 其贴图需要追加 _00 帧后缀才能命中。普通物品不存在该变体，强行回退只会 404。
  const MULTI_FRAME_ITEMS = new Set([
    "shield",
    "banner",
    "standing_banner",
    "wall_banner",
    "bed",
    "chest",
    "trapped_chest",
    "ender_chest",
    "oak_door",
    "iron_door",
    "wooden_door",
    "dark_oak_door",
    "white_bed",
    "red_bed",
    "black_bed",
  ]);

  const getUnknownItemUrl = (): string =>
    "https://assets.mcasset.cloud/26.3/assets/minecraft/textures/item/barrier.png";

  const handleImageError = () => {
    const baseId = stripEnchantedPrefix(item.id.replace("minecraft:", ""));
    // stage 0 -> 1：渲染 API 失败，退回 26.3 原版贴图（普通物品大概率能命中）
    if (imgStageRef.current === 0) {
      imgStageRef.current = 1;
      setImgSrc(getLegacyItemImageUrl(item.id));
      return;
    }
    // stage 1 -> 2：仅对已知多帧物品尝试 _00 方向帧
    if (imgStageRef.current === 1) {
      imgStageRef.current = 2;
      if (MULTI_FRAME_ITEMS.has(baseId)) {
        setImgSrc(getLegacyItemImageUrl(item.id).replace(".png", "_00.png"));
        return;
      }
    }
    // stage 2：其余物品确实无可用贴图，回退到「未知物品」图标（barrier），
    // 不再伪装成普通书（paper）。
    imgStageRef.current = 3;
    setImgSrc(getUnknownItemUrl());
  };

  const cancelHide = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = null;
  };

  const scheduleHide = () => {
    cancelHide();
    hideTimer.current = setTimeout(() => setTooltip(null), 120);
  };

  const showTooltip = (event: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia("(max-width: 767px)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    // 选空间更大的一侧，并把提示框高度限制在剩余视口内，超高时自身滚动。
    const spaceAbove = Math.max(64, rect.top - 12);
    const spaceBelow = Math.max(64, window.innerHeight - rect.bottom - 12);
    const below = spaceBelow > spaceAbove;
    const maxHeight = below ? spaceBelow : spaceAbove;
    const halfWidth = 168; // max-w-xs = 20rem
    const left = Math.max(
      halfWidth + 8,
      Math.min(rect.left + rect.width / 2, window.innerWidth - halfWidth - 8),
    );
    setTooltip({ left, top: below ? rect.bottom + 8 : rect.top - 8, below, maxHeight });
  };

  return (
    <div
      onMouseEnter={(event) => {
        cancelHide();
        showTooltip(event);
      }}
      onMouseLeave={scheduleHide}
      className="relative flex aspect-square w-full items-center justify-center rounded-lg border border-foreground/10 bg-secondary/50 transition-colors hover:border-foreground/20"
    >
      {imgSrc && (
        <img
          src={imgSrc}
          alt={displayName}
          className="h-2/3 w-2/3 object-contain"
          onError={handleImageError}
        />
      )}
      {/* 附魔/特效紫光：仅覆盖在图标之上，动态扫光动画 */}
      {(item.id.replace("minecraft:", "").startsWith("enchanted_") ||
        (enchants && enchants.length > 0)) && <span className="enchant-glint" aria-hidden="true" />}
      {count > 1 && (
        <span className="absolute right-0 bottom-0 rounded bg-black/60 px-1 text-[10px] leading-none text-white">
          {count}
        </span>
      )}

      {/* 桌面端悬浮提示：挂到 body，避免被个人中心的 stacking context 和固定导航栏盖住 */}
      {tooltip &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tooltipRef}
            role="tooltip"
            onMouseEnter={cancelHide}
            onMouseLeave={scheduleHide}
            style={{
              left: tooltip.left,
              top: tooltip.top,
              maxHeight: tooltip.maxHeight,
              overflowY: "auto",
              transform: tooltip.below ? "translate(-50%, 0)" : "translate(-50%, -100%)",
            }}
            className="fixed z-100 w-max max-w-[min(20rem,calc(100vw-2rem))] overscroll-contain rounded-lg border border-border bg-popover p-2.5 shadow-xl"
          >
            <ItemDetailsContent item={item} showDataComponents={showDataComponents} />
          </div>,
          document.body,
        )}

      {/* 手机端点击查看详情：用悬浮窗替代不可用/易误触的 hover 提示 */}
      {onInspect && (
        <button
          type="button"
          onClick={() => onInspect(item)}
          aria-label={`查看 ${displayName} 详情`}
          className="absolute inset-0 z-10 md:hidden"
        >
          <span className="absolute bottom-0 left-0 rounded bg-black/60 p-0.5 text-white">
            <InfoIcon className="h-3 w-3" />
          </span>
        </button>
      )}
    </div>
  );
};

/* ---------- 通用分页条（统计与成就共用） ---------- */
const Pager = ({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (next: number) => void;
}) => (
  <div className="mt-6 flex items-center justify-center gap-3">
    <Button
      variant="outline"
      size="sm"
      className="rounded-xl"
      disabled={page === 0}
      onClick={() => onChange(Math.max(0, page - 1))}
    >
      上一页
    </Button>
    <span className="min-w-12 text-center text-xs text-muted-foreground tabular-nums">
      {page + 1} / {totalPages}
    </span>
    <Button
      variant="outline"
      size="sm"
      className="rounded-xl"
      disabled={page >= totalPages - 1}
      onClick={() => onChange(Math.min(totalPages - 1, page + 1))}
    >
      下一页
    </Button>
  </div>
);

/* ---------- 页面组件 ---------- */
function ProfileContent() {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isGithubUser, setIsGithubUser] = useState(false);
  const [githubName, setGithubName] = useState("");
  // GitHub 绑定状态（仅玩家账号查询；GitHub 独立身份不查）
  const [githubLink, setGithubLink] = useState<{
    bound: boolean;
    github_login: string | null;
  } | null>(null);
  const [githubBusy, setGithubBusy] = useState(false);
  const [githubNotice, setGithubNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(
    null,
  );
  // 皮肤预览来源：官服（正版 UUID）或 LittleSkin（按角色名查）
  const [skinSource, setSkinSource] = useState<"auto" | "littleskin">("auto");
  const [littleSkinInput, setLittleSkinInput] = useState("");
  const [littleSkinName, setLittleSkinName] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: ProfileTab = (PROFILE_TABS as readonly string[]).includes(tabParam ?? "")
    ? (tabParam as ProfileTab)
    : "info";
  const tabHref = (tab: ProfileTab) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    return `/profile?${params.toString()}`;
  };

  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        // 注意：ep_session 是 HttpOnly cookie，前端 document.cookie 读不到，
        // 所以不能用它判断登录态。改由服务端鉴权接口 /api/users/info 决定：
        // 返回 401 表示未登录（会话缺失/失效），才跳转登录页。

        // GitHub 登录用户为独立身份，不查询 Minecraft 游戏资料。
        // ep_provider / mc_user 是明文 cookie，前端可读。
        const provider = document.cookie
          .split("; ")
          .find((c) => c.startsWith("ep_provider="))
          ?.split("=")[1];
        if (provider === "github") {
          const gh = document.cookie
            .split("; ")
            .find((c) => c.startsWith("mc_user="))
            ?.split("=")[1];
          setGithubName(gh ? decodeURIComponent(gh) : "GitHub 用户");
          setIsGithubUser(true);
          setLoading(false);
          return;
        }

        const res = await fetch("/api/users/info");
        if (res.status === 401) {
          router.push("/login?redirect=/profile");
          return;
        }
        if (res.status === 429) {
          // 适配后端限流：避免抛错中断页面，给出友好提示
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || "请求过于频繁，请稍后再试");
        }
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.detail || "获取失败");
        }
        const data = await res.json();

        let inventory: InventoryItem[] = [];
        let enderItems: InventoryItem[] = [];

        // 1. 从 nbt.Inventory 获取普通物品
        if (data.nbt?.Inventory && Array.isArray(data.nbt.Inventory)) {
          inventory = normalizeInventory(data.nbt.Inventory);
        }

        // 1.5 从 nbt.EnderItems 获取末影箱物品
        if (data.nbt?.EnderItems && Array.isArray(data.nbt.EnderItems)) {
          enderItems = normalizeInventory(data.nbt.EnderItems);
        }

        // 2. 从 nbt.equipment 获取盔甲
        if (data.nbt?.equipment && typeof data.nbt.equipment === "object") {
          const equip = data.nbt.equipment;
          const slotMap: Record<string, number> = {
            head: 39,
            chest: 38,
            legs: 37,
            feet: 36,
          };
          for (const [key, item] of Object.entries(equip)) {
            // 修复类型错误：使用 'id' in item 进行类型守卫
            if (item && typeof item === "object" && "id" in item && (item as any).id) {
              const converted = normalizeInventory([item as any]);
              if (converted.length > 0) {
                const invItem = converted[0];
                invItem.Slot = slotMap[key]; // 强制设置槽位
                inventory.push(invItem);
              }
            }
          }
        }

        setUserInfo({
          ...data,
          inventory,
          enderItems,
          stats: data.stats ?? null,
          advancements: data.advancements ?? null,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "加载用户信息失败");
      } finally {
        setLoading(false);
      }
    };
    fetchUserInfo();
  }, [router]);

  // 查询当前玩家绑定的 GitHub（GitHub 独立身份不会走到这里）
  useEffect(() => {
    if (!userInfo) return;
    let cancelled = false;
    fetch("/api/auth/github/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || typeof data.bound !== "boolean") return;
        setGithubLink({ bound: data.bound, github_login: data.github_login ?? null });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userInfo]);

  // GitHub 绑定回调跳转回来的结果提示（?github=bound / ?github=error&message=...）
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const gh = params.get("github");
    if (gh === "bound") {
      setGithubNotice({ kind: "ok", text: "GitHub 账号绑定成功" });
    } else if (gh === "error") {
      setGithubNotice({ kind: "error", text: params.get("message") || "GitHub 绑定失败，请重试" });
    }
    if (gh) {
      // 清掉查询参数，避免刷新后重复提示
      params.delete("github");
      params.delete("message");
      const query = params.toString();
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
      );
    }
  }, []);

  const handleLogout = async () => {
    // 清除前端显示态
    document.cookie = "mc_user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    document.cookie = "ep_provider=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    // 清除服务端 HttpOnly 签名会话 cookie
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // 忽略网络错误，前端态已清理
    }
    router.push("/");
    router.refresh();
  };

  const handleUnbindGithub = async () => {
    if (githubBusy) return;
    if (!window.confirm("确定要解绑当前 GitHub 账号吗？解绑后将无法用 GitHub 登录该玩家账号。")) {
      return;
    }
    setGithubBusy(true);
    setGithubNotice(null);
    try {
      const res = await fetch("/api/auth/github/status", { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.success !== true) {
        setGithubNotice({ kind: "error", text: data?.message || "解绑失败，请稍后重试" });
        return;
      }
      setGithubLink({ bound: false, github_login: null });
      setGithubNotice({ kind: "ok", text: "已解绑 GitHub 账号" });
    } catch {
      setGithubNotice({ kind: "error", text: "网络请求失败，请稍后重试" });
    } finally {
      setGithubBusy(false);
    }
  };

  if (loading) {
    return <ProfileSkeleton />;
  }

  /* 背包 / 末影箱 格子区块 */
  const InventoryPanel = ({
    items,
    showArmor = false,
  }: {
    items: InventoryItem[];
    showArmor?: boolean;
  }) => {
    // 末影箱物品通常不带 Slot，按数组顺序映射到主背包区域（9 + 0..26）
    const hasSlot = items.some((it) => typeof it.Slot === "number");
    const orderedItems = hasSlot ? items : items.map((it, i) => ({ ...it, Slot: 9 + i }));
    const [showDataComponents, setShowDataComponents] = useState(false);
    const [inspectItem, setInspectItem] = useState<InventoryItem | null>(null);

    const getItemBySlotLocal = (slot: number) => orderedItems.find((item) => item.Slot === slot);

    return (
      <>
        <div className={PANEL_CARD}>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className={SECTION_LABEL}>{showArmor ? "02 / Inventory" : "03 / Ender chest"}</p>
              <h3 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                <PackageIcon className="h-5 w-5 text-primary" />
                {showArmor ? "背包物品" : "末影箱物品"}
                <span className={CHIP}>{items.length}</span>
              </h3>
            </div>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-secondary/50 px-3 py-2 text-xs text-muted-foreground select-none">
              <Switch
                checked={showDataComponents}
                onCheckedChange={setShowDataComponents}
                aria-label="显示数据组件"
              />
              显示数据组件
            </label>
          </div>

          {showArmor && (
            <div className="mb-3 grid w-full max-w-md grid-cols-9 gap-1.5 sm:gap-2">
              {/* 盔甲占前 4 列，副手固定在最右（第 9 列），格子尺寸与主背包一致 */}
              {[39, 38, 37, 36].map((slot) => (
                <ItemSlot
                  key={`armor-${slot}`}
                  item={getItemBySlotLocal(slot)}
                  showDataComponents={showDataComponents}
                  onInspect={setInspectItem}
                />
              ))}
              <div className="col-span-4" />
              <ItemSlot
                key="offhand"
                item={getItemBySlotLocal(40)}
                showDataComponents={showDataComponents}
                onInspect={setInspectItem}
              />
            </div>
          )}

          <div className="grid w-full max-w-md grid-cols-9 gap-1.5 sm:gap-2">
            {Array.from({ length: 27 }, (_, i) => {
              const slot = 9 + i;
              return (
                <ItemSlot
                  key={`main-${slot}`}
                  item={getItemBySlotLocal(slot)}
                  showDataComponents={showDataComponents}
                  onInspect={setInspectItem}
                />
              );
            })}
          </div>

          <div className="mt-1.5 grid w-full max-w-md grid-cols-9 gap-1.5 border-t border-foreground/10 pt-3 sm:mt-2 sm:pt-4">
            {Array.from({ length: 9 }, (_, i) => {
              const slot = i;
              return (
                <ItemSlot
                  key={`hotbar-${slot}`}
                  item={getItemBySlotLocal(slot)}
                  showDataComponents={showDataComponents}
                  onInspect={setInspectItem}
                />
              );
            })}
          </div>
        </div>

        {inspectItem && (
          <Dialog open onOpenChange={(open) => !open && setInspectItem(null)}>
            <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-2xl sm:max-w-md">
              <DialogHeader>
                <DialogTitle>物品详情</DialogTitle>
                <DialogDescription>点击空白处或右上角关闭。</DialogDescription>
              </DialogHeader>
              <ItemDetailsContent item={inspectItem} showDataComponents={showDataComponents} />
            </DialogContent>
          </Dialog>
        )}
      </>
    );
  };

  /* ---------- 统计信息：原版 statistics 格式 ---------- */
  // 分类中文名
  const STAT_CATEGORY_LABELS: Record<string, string> = {
    "minecraft:custom": "综合",
    "minecraft:mined": "挖掘方块",
    "minecraft:crafted": "合成物品",
    "minecraft:used": "使用物品",
    "minecraft:broken": "损坏物品",
    "minecraft:picked_up": "捡起物品",
    "minecraft:dropped": "丢弃物品",
    "minecraft:killed": "击杀生物",
    "minecraft:killed_by": "被击杀",
  };

  // 综合指标中文名（custom 下的常用 key）
  const CUSTOM_STAT_LABELS: Record<string, string> = {
    "minecraft:play_time": "游戏时长",
    "minecraft:total_world_time": "总世界时间",
    "minecraft:time_since_death": "距上次死亡",
    "minecraft:time_since_rest": "距上次休息",
    "minecraft:mob_kills": "击杀生物",
    "minecraft:player_kills": "击杀玩家",
    "minecraft:deaths": "死亡次数",
    "minecraft:damage_dealt": "造成伤害",
    "minecraft:damage_taken": "承受伤害",
    "minecraft:jump": "跳跃次数",
    "minecraft:walk_one_cm": "行走距离",
    "minecraft:sprint_one_cm": "疾跑距离",
    "minecraft:crouch_one_cm": "潜行距离",
    "minecraft:swim_one_cm": "游泳距离",
    "minecraft:fly_one_cm": "飞行距离",
    "minecraft:fall_one_cm": "掉落距离",
    "minecraft:climb_one_cm": "攀爬距离",
    "minecraft:horse_one_cm": "骑马距离",
    "minecraft:walk_under_water_one_cm": "水下行走距离",
    "minecraft:walk_on_water_one_cm": "水上行走距离",
    "minecraft:leave_game": "退出游戏",
    "minecraft:talked_to_villager": "与村民交谈",
    "minecraft:traded_with_villager": "与村民交易",
    "minecraft:enchant_item": "附魔物品",
    "minecraft:interact_with_crafting_table": "使用工作台",
    "minecraft:interact_with_furnace": "使用熔炉",
    "minecraft:interact_with_blast_furnace": "使用高炉",
    "minecraft:interact_with_smoker": "使用烟熏炉",
    "minecraft:interact_with_anvil": "使用铁砧",
    "minecraft:interact_with_grindstone": "使用砂轮",
    "minecraft:open_chest": "打开箱子",
    "minecraft:open_barrel": "打开木桶",
    "minecraft:bell_ring": "敲响钟",
    "minecraft:drop": "丢弃次数",
    "minecraft:sneak_time": "潜行时间",
  };

  const formatCm = (cm: number): string => {
    if (cm >= 100000) return `${(cm / 100000).toFixed(1)} km`;
    if (cm >= 100) return `${(cm / 100).toFixed(1)} m`;
    return `${cm} cm`;
  };

  const formatTicks = (ticks: number): string => {
    const totalSec = Math.floor(ticks / 20);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    if (d > 0) return `${d} 天 ${h} 小时`;
    if (h > 0) return `${h} 小时 ${m} 分`;
    return `${m} 分`;
  };

  const formatStatValue = (key: string, value: number): string => {
    if (key.includes("_one_cm")) return formatCm(value);
    if (key.endsWith("_time") || key.startsWith("minecraft:time_since")) return formatTicks(value);
    return formatNumber(value);
  };

  // 取物品/实体 id 的简短中文或保留英文 id
  const shortId = (id: string): string => id.replace(/^minecraft:/, "");

  const StatsPanel = () => {
    const rawStats = userInfo?.stats?.stats ?? {};
    const categories = Object.entries(rawStats).filter(([, v]) => v && Object.keys(v).length > 0);
    const STAT_PAGE_SIZE = 12;

    // 当前选中的统计子选项卡（默认第一个有数据的分类）
    const [activeCat, setActiveCat] = useState<string | null>(null);
    const currentCat = activeCat ?? categories[0]?.[0] ?? null;
    const [page, setPage] = useState(0);
    type SortMode = "value_desc" | "value_asc" | "name_asc" | "name_desc";
    const [sortMode, setSortMode] = useState<SortMode>("value_desc");

    // 切换分类时重置页码与排序
    const selectCat = (cat: string) => {
      setActiveCat(cat);
      setPage(0);
      setSortMode("value_desc");
    };

    const totalDone = (() => {
      if (!userInfo?.stats) return null;
      const all = Object.values(rawStats).flatMap((cat) => Object.values(cat ?? {}));
      return all.reduce((a, b) => a + (typeof b === "number" ? b : 0), 0);
    })();

    const activeEntries = currentCat ? (rawStats[currentCat] ?? {}) : {};
    const displayName = (id: string): string => {
      const isCustom = currentCat === "minecraft:custom";
      const isEntity = currentCat === "minecraft:killed" || currentCat === "minecraft:killed_by";
      return isCustom
        ? (CUSTOM_STAT_LABELS[id] ?? shortId(id))
        : isEntity
          ? getEntityDisplayName(id)
          : getItemDisplayName(id);
    };
    const sorted = (() => {
      const entries = Object.entries(activeEntries) as [string, number][];
      switch (sortMode) {
        case "value_asc":
          return entries.sort((a, b) => a[1] - b[1]);
        case "name_asc":
          return entries.sort((a, b) =>
            displayName(a[0]).localeCompare(displayName(b[0]), "zh-Hans-CN"),
          );
        case "name_desc":
          return entries.sort((a, b) =>
            displayName(b[0]).localeCompare(displayName(a[0]), "zh-Hans-CN"),
          );
        case "value_desc":
        default:
          return entries.sort((a, b) => b[1] - a[1]);
      }
    })();
    const totalPages = Math.max(1, Math.ceil(sorted.length / STAT_PAGE_SIZE));
    const safePage = Math.min(page, totalPages - 1);
    const pageItems = sorted.slice(
      safePage * STAT_PAGE_SIZE,
      safePage * STAT_PAGE_SIZE + STAT_PAGE_SIZE,
    );

    return (
      <div className={PANEL_CARD}>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={SECTION_LABEL}>04 / Statistics</p>
            <h3 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              <UserIcon className="h-5 w-5 text-primary" />
              统计信息
            </h3>
          </div>
          {totalDone !== null && <span className={CHIP}>累计 {formatNumber(totalDone)}</span>}
        </div>

        {categories.length === 0 ? (
          <p className="border-y border-foreground/10 py-5 text-sm text-muted-foreground">
            暂无统计数据
          </p>
        ) : (
          <>
            {/* 统计子选项卡：按分类 */}
            <div className={SEGMENT_BAR}>
              {categories.map(([category, entries]) => {
                const label = STAT_CATEGORY_LABELS[category] ?? category;
                const count = Object.keys(entries ?? {}).length;
                const active = category === currentCat;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => selectCat(category)}
                    className={`${SEGMENT_ITEM} ${active ? SEGMENT_ACTIVE : SEGMENT_IDLE}`}
                  >
                    {label}
                    <span className="ml-1.5 text-xs text-muted-foreground">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* 排序方式 */}
            {currentCat && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs text-muted-foreground">排序</span>
                <div className="inline-flex flex-wrap gap-1 rounded-xl bg-secondary/40 p-1">
                  {[
                    { key: "value_desc", label: "数值 ↓" },
                    { key: "value_asc", label: "数值 ↑" },
                    { key: "name_asc", label: "名称 A→Z" },
                    { key: "name_desc", label: "名称 Z→A" },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setSortMode(opt.key as SortMode);
                        setPage(0);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        sortMode === opt.key
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 当前分类内容 + 分页 */}
            {currentCat && (
              <>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {pageItems.map(([id, val]) => {
                    const name = displayName(id);
                    return (
                      <div key={id} className="rounded-xl bg-secondary/40 p-3.5">
                        <p className="truncate text-xs text-muted-foreground" title={id}>
                          {name}
                        </p>
                        <p className="mt-1 text-lg font-bold text-foreground tabular-nums">
                          {formatStatValue(id, val as number)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <Pager page={safePage} totalPages={totalPages} onChange={setPage} />
                )}
              </>
            )}
          </>
        )}
      </div>
    );
  };

  /* ---------- 成就 / 进度（advancements） ---------- */
  const AchievementsPanel = () => {
    const [translations, setTranslations] = useState<Record<
      string,
      [string, TranslationSource]
    > | null>(null);

    useEffect(() => {
      let alive = true;
      loadAchievementTranslations().then((data) => {
        if (alive) setTranslations(data);
      });
      return () => {
        alive = false;
      };
    }, []);

    const advs = userInfo?.advancements ?? {};
    // 只展示原版与本服安装的两个数据包；其他模组带来的进度条目不显示，
    // 否则列表会被玩家自行安装的 mod 成就淹没，且我们也没有它们的中文译名。
    const allowedPrefixes = ["minecraft:", "blazeandcave:", "bacaped:"];
    const allEntries = Object.entries(advs).filter(([id]) =>
      allowedPrefixes.some((prefix) => id.startsWith(prefix)),
    );
    const hiddenCount = Object.keys(advs).length - allEntries.length;
    const doneCount = allEntries.filter(([, v]) => v?.done).length;
    const total = allEntries.length;

    const [page, setPage] = useState(0);
    const [onlyDone, setOnlyDone] = useState(false);
    const PAGE_SIZE = 40;

    const filtered = onlyDone ? allEntries.filter(([, v]) => v?.done) : allEntries;
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages - 1);
    const pageItems = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

    return (
      <div className={PANEL_CARD}>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={SECTION_LABEL}>05 / Advancements</p>
            <h3 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              <UserIcon className="h-5 w-5 text-primary" />
              成就 / 进度
            </h3>
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-secondary/50 px-3 py-2 text-xs text-muted-foreground select-none">
            <Switch
              checked={onlyDone}
              onCheckedChange={(checked) => {
                setOnlyDone(checked);
                setPage(0);
              }}
              aria-label="仅看已完成"
            />
            仅看已完成
          </label>
        </div>

        {total > 0 && (
          <div className="mb-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                已完成 <strong className="font-semibold text-foreground">{doneCount}</strong> /{" "}
                {total}
                {hiddenCount > 0 && (
                  <span className="ml-2">（已隐藏 {hiddenCount} 项其他进度）</span>
                )}
              </span>
              <span className="tabular-nums">{Math.round((doneCount / total) * 100)}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${(doneCount / total) * 100}%` }}
              />
            </div>
          </div>
        )}

        {total === 0 ? (
          <p className="border-y border-foreground/10 py-5 text-sm text-muted-foreground">
            暂无成就数据
          </p>
        ) : pageItems.length === 0 ? (
          <p className="border-y border-foreground/10 py-5 text-sm text-muted-foreground">
            没有符合条件的成就
          </p>
        ) : (
          <>
            <div className="grid gap-2 sm:grid-cols-2">
              {pageItems.map(([id, v]) => (
                <div
                  key={id}
                  className="flex items-center gap-3 rounded-xl border border-foreground/10 bg-secondary/40 p-3"
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      v?.done ? "bg-primary" : "bg-muted-foreground/30"
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className="block truncate text-sm text-foreground/85"
                      title={translateAchievement(translations, id)?.zh ?? id}
                    >
                      {translateAchievement(translations, id)?.zh ?? shortId(id)}
                    </span>
                    {translations && translateAchievement(translations, id) && (
                      <span className="block truncate text-[10px] text-muted-foreground" title={id}>
                        {shortId(id)}
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>

            <Pager page={safePage} totalPages={totalPages} onChange={setPage} />
          </>
        )}

        <details className="mt-6 border-t border-foreground/10 pt-4 text-xs text-muted-foreground">
          <summary className="cursor-pointer select-none">中文翻译署名</summary>
          <ul className="mt-2 space-y-1">
            {ACHIEVEMENT_TRANSLATION_CREDITS.map((credit) => (
              <li key={credit.pack}>
                {credit.pack} — {credit.authors}
              </li>
            ))}
          </ul>
        </details>
      </div>
    );
  };

  const tabs: {
    id: ProfileTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    group: "account" | "game";
  }[] = [
    { id: "info", label: "基础信息", icon: UserIcon, group: "account" },
    { id: "github", label: "GitHub 绑定", icon: GithubIcon, group: "account" },
    { id: "inventory", label: "背包", icon: PackageIcon, group: "game" },
    { id: "ender", label: "末影箱", icon: DatabaseIcon, group: "game" },
    { id: "stats", label: "统计信息", icon: BarChart3Icon, group: "game" },
    { id: "achievements", label: "成就", icon: TrophyIcon, group: "game" },
  ];
  const tabGroups = [
    { label: "账户", items: tabs.filter((tab) => tab.group === "account") },
    { label: "游戏数据", items: tabs.filter((tab) => tab.group === "game") },
  ];

  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
        <header className="mb-10 border-b border-foreground/10 pb-6">
          <p className={SECTION_LABEL}>My profile</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            个人中心
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">查看你的账号信息、游戏资料与成就进度</p>
        </header>

        {error && (
          <div className="mb-6 rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {isGithubUser && (
          <div className="mb-6 rounded-3xl border border-primary/25 bg-card p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-2xl font-bold text-primary sm:h-20 sm:w-20 sm:text-3xl">
                {githubName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold text-foreground">{githubName}</h2>
                <span className={`mt-2 inline-flex items-center gap-1 ${CHIP}`}>
                  通过 GitHub 登录
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="ml-auto hidden shrink-0 rounded-xl sm:inline-flex"
              >
                <LogOutIcon className="h-4 w-4" />
                退出登录
              </Button>
            </div>
            <div className="mt-6 flex items-start gap-3 rounded-2xl bg-secondary/50 px-4 py-3 text-sm text-muted-foreground">
              <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p>
                该 GitHub 账号尚未绑定 Minecraft 玩家账号，因此
                <span className="font-medium text-foreground">无法查询游戏资料</span>
                （如背包、统计、成就等）。请先使用 Minecraft 用户名和密码登录，在个人中心完成 GitHub
                绑定；绑定后即可直接用 GitHub 登录并查看游戏数据。
              </p>
            </div>
          </div>
        )}

        {githubNotice && (
          <div
            className={`mb-4 rounded-2xl border px-4 py-2.5 text-sm ${
              githubNotice.kind === "ok"
                ? "border-primary/25 bg-primary/5 text-primary"
                : "border-destructive/20 bg-destructive/5 text-destructive"
            }`}
          >
            {githubNotice.text}
          </div>
        )}

        {userInfo && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
            {/* 左侧栏：用户摘要 + 分组导航 */}
            <aside className="min-w-0">
              <div className="space-y-4 lg:sticky lg:top-24">
                <div className="rounded-2xl border border-foreground/10 bg-card p-4 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-lg font-bold text-primary">
                      {userInfo.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-foreground">
                        {userInfo.name}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className={`inline-flex items-center gap-1 ${CHIP}`}>
                          <ShieldIcon className="h-3 w-3" />
                          普通用户
                        </span>
                        {userInfo.ban && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-0.5 text-[11px] font-medium text-destructive">
                            <BanIcon className="h-3 w-3" />
                            已封禁
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    注册 {getDaysSince(userInfo.createdAt)} 天
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    className="mt-3 w-full rounded-xl"
                  >
                    <LogOutIcon className="h-4 w-4" />
                    退出登录
                  </Button>
                </div>

                <nav
                  aria-label="个人中心导航"
                  className="rounded-2xl border border-foreground/10 bg-card p-1.5 shadow-sm"
                >
                  <div className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-0 lg:overflow-visible lg:p-1">
                    {tabGroups.map((group, groupIndex) => (
                      <div
                        key={group.label}
                        className={`flex shrink-0 gap-1 lg:block ${
                          groupIndex > 0
                            ? "lg:mt-3 lg:border-t lg:border-foreground/10 lg:pt-3"
                            : ""
                        }`}
                      >
                        <p className="hidden px-3 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground lg:block">
                          {group.label}
                        </p>
                        {group.items.map((tab) => {
                          const Icon = tab.icon;
                          const active = activeTab === tab.id;
                          return (
                            <Link
                              key={tab.id}
                              href={tabHref(tab.id)}
                              scroll={false}
                              aria-current={active ? "page" : undefined}
                              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none ${
                                active
                                  ? "bg-primary/10 text-primary"
                                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                              }`}
                            >
                              <Icon className="h-4 w-4 shrink-0" />
                              {tab.label}
                            </Link>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </nav>
              </div>
            </aside>

            {/* 右侧内容区：当前标签页 */}
            <div className="min-w-0">
              {activeTab === "info" && (
                <div className={PANEL_CARD}>
                  <div className="mb-6">
                    <p className={SECTION_LABEL}>01 / Profile</p>
                    <h3 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                      <UserIcon className="h-5 w-5 text-primary" />
                      基本信息
                    </h3>
                  </div>

                  {/* 双栏：电脑端左信息、右皮肤；手机端单栏（信息在上、皮肤在下） */}
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
                    {/* 左栏：基础信息 */}
                    <div className="min-w-0">
                      <div className="divide-y divide-foreground/10 border-y border-foreground/10">
                        {[
                          ["用户名", userInfo.name],
                          [
                            "UUID",
                            <span key="uuid" className="font-mono text-xs break-all">
                              {userInfo.uuid}
                            </span>,
                          ],
                          [
                            "最后登录 IP",
                            <span key="ip" className="font-mono text-xs">
                              {userInfo.ip}
                            </span>,
                          ],
                          ["最后登录地点", userInfo.ipLocation],
                          ["注册时间", formatTime(userInfo.createdAt)],
                          [
                            "最后登录",
                            <>
                              <span>{getRelativeTime(userInfo.lastActive)}</span>
                              <p className="text-xs text-muted-foreground">
                                {formatTime(userInfo.lastActive)}
                              </p>
                            </>,
                          ],
                        ].map(([label, value], idx) => (
                          <div
                            key={idx}
                            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 py-3"
                          >
                            <span className="text-sm text-muted-foreground">{label}</span>
                            <span className="text-right text-sm font-medium text-foreground">
                              {value}
                            </span>
                          </div>
                        ))}
                        {(() => {
                          const extracted = extractTotalExpFromNbt(userInfo.nbt);
                          const totalExp = extracted === undefined ? NaN : Number(extracted);
                          if (extracted === undefined || Number.isNaN(totalExp)) {
                            return (
                              <div className="flex items-center justify-between py-3">
                                <span className="text-sm text-muted-foreground">经验等级</span>
                                <span className="text-sm text-muted-foreground">无经验数据</span>
                              </div>
                            );
                          }
                          const level = getLevelByTotalExp(totalExp);
                          return (
                            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 py-3">
                              <span className="text-sm text-muted-foreground">经验等级</span>
                              <span className="text-right text-sm font-medium text-foreground tabular-nums">
                                Lv.{level}
                                <span className="ml-2 text-xs font-normal text-muted-foreground">
                                  总经验 {formatNumber(totalExp)}
                                </span>
                              </span>
                            </div>
                          );
                        })()}

                        {/* QQ */}
                        <div className="flex items-center justify-between gap-4 py-3">
                          <span className="text-sm text-muted-foreground">QQ 绑定</span>
                          {userInfo.qq ? (
                            <div className="flex min-w-0 items-center gap-3">
                              <img
                                src={`https://q.qlogo.cn/g?b=qq&nk=${userInfo.qq.uuid}&s=640`}
                                alt="QQ头像"
                                className="h-8 w-8 shrink-0 rounded-full border border-foreground/10"
                                onError={(e) =>
                                  ((e.target as HTMLImageElement).style.display = "none")
                                }
                              />
                              <div className="min-w-0 text-right">
                                <span className="block truncate text-sm font-medium text-foreground">
                                  {userInfo.qq.name || userInfo.qq.uuid}
                                </span>
                                <p className="text-xs text-muted-foreground">
                                  QQ号: {userInfo.qq.uuid}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">未绑定</span>
                          )}
                        </div>

                        {/* 封禁状态 */}
                        <div className="flex items-center justify-between py-3">
                          <span className="text-sm text-muted-foreground">封禁状态</span>
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              userInfo.ban
                                ? "bg-destructive/10 text-destructive"
                                : "bg-primary/10 text-primary"
                            }`}
                          >
                            {userInfo.ban ? "已封禁" : "正常"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 右栏：3D 皮肤预览（电脑端在右侧，手机端自动落到底部） */}
                    <div className="flex justify-center md:sticky md:top-24 md:justify-start">
                      <div className="w-full max-w-xs rounded-2xl border border-foreground/10 bg-secondary/30 p-4">
                        {/* 用角色名查而不是 UUID：离线认证模式（LittleSkin 之类）的 UUID
                          是按名字哈希生成的，在各家皮肤站上都不存在，拿它去查必然空手而归。
                          角色名在正版与 LittleSkin 两边都能用。 */}
                        <SkinViewer
                          name={skinSource === "auto" ? userInfo.name : littleSkinName || undefined}
                          source={skinSource}
                          width={280}
                          height={360}
                        />
                        <p className="mt-3 text-center text-xs text-muted-foreground">
                          {skinSource === "auto"
                            ? "你的 Minecraft 皮肤（3D 立体预览）"
                            : "LittleSkin 角色皮肤（3D 立体预览）"}
                        </p>

                        {/* 皮肤来源切换：官服用登录账号的 UUID，LittleSkin 需要角色名 */}
                        <div className="mt-3 flex items-center justify-center gap-1 rounded-xl bg-secondary/60 p-1 text-xs">
                          {(
                            [
                              { key: "auto", label: "官服" },
                              { key: "littleskin", label: "LittleSkin" },
                            ] as const
                          ).map((option) => (
                            <button
                              key={option.key}
                              type="button"
                              onClick={() => setSkinSource(option.key)}
                              aria-pressed={skinSource === option.key}
                              className={`flex-1 rounded-lg px-2 py-1.5 font-medium transition-colors ${
                                skinSource === option.key
                                  ? "bg-card text-foreground shadow-sm"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>

                        {skinSource === "littleskin" && (
                          <div className="mt-2 flex gap-1.5">
                            <input
                              value={littleSkinInput}
                              onChange={(event) => setLittleSkinInput(event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  setLittleSkinName(littleSkinInput.trim());
                                }
                              }}
                              placeholder="LittleSkin 角色名"
                              aria-label="LittleSkin 角色名"
                              className="min-w-0 flex-1 rounded-lg border border-foreground/10 bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none"
                            />
                            <Button
                              size="xs"
                              className="shrink-0 rounded-lg"
                              onClick={() => setLittleSkinName(littleSkinInput.trim())}
                            >
                              查看
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <AiDataConsent />
                </div>
              )}

              {activeTab === "github" && (
                <div className={PANEL_CARD}>
                  <div className="mb-6">
                    <p className={SECTION_LABEL}>06 / Account</p>
                    <h3 className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                      <GithubIcon className="h-5 w-5 text-primary" />
                      GitHub 绑定
                    </h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      绑定后可直接使用 GitHub 登录本账号；每个玩家账号仅支持绑定一个 GitHub 账号。
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-foreground/10 bg-secondary/30 px-4 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-card text-foreground">
                        <GithubIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        {githubLink === null ? (
                          <Skeleton className="h-4 w-40 rounded-full" />
                        ) : (
                          <p className="truncate text-sm font-medium text-foreground">
                            {githubLink.bound
                              ? `已绑定 @${githubLink.github_login ?? ""}`
                              : "尚未绑定 GitHub 账号"}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {githubLink?.bound
                            ? "可直接使用 GitHub 登录本账号"
                            : "绑定后可直接使用 GitHub 登录本账号"}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {githubLink === null ? (
                        <Skeleton className="h-8 w-24 rounded-xl" />
                      ) : githubLink.bound ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-xl"
                          onClick={handleUnbindGithub}
                          disabled={githubBusy}
                        >
                          {githubBusy && <Loader2Icon className="h-3.5 w-3.5 animate-spin" />}
                          解绑
                        </Button>
                      ) : (
                        <Button asChild size="sm" className="rounded-xl">
                          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 需要整页跳转到 OAuth 路由，不能用客户端路由 */}
                          <a href="/api/auth/github?mode=bind">绑定 GitHub</a>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "inventory" && <InventoryPanel items={userInfo.inventory} showArmor />}

              {activeTab === "ender" && <InventoryPanel items={userInfo.enderItems} />}

              {activeTab === "stats" && <StatsPanel />}

              {activeTab === "achievements" && <AchievementsPanel />}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
