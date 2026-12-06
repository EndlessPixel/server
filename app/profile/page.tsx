"use client";

import React, { useState, useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  UserIcon,
  ShieldIcon,
  LogOutIcon,
  Loader2Icon,
  BanIcon,
  PackageIcon,
  DatabaseIcon,
  InfoIcon,
} from "lucide-react";
import { getEnchantmentDisplayName } from "@/lib/enchantments";
import { getItemDisplayName, getEntityDisplayName } from "@/lib/items";
import SkinViewer from "@/components/skin-viewer";
import { AiDataConsent } from "@/components/ai-data-consent";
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
    return <div className="h-12 w-12 rounded border border-foreground/10 bg-secondary" />;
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
      className="relative flex h-12 w-12 items-center justify-center rounded border border-foreground/10 bg-secondary"
    >
      {imgSrc && (
        <img
          src={imgSrc}
          alt={displayName}
          className="h-8 w-8 object-contain"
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

/* ---------- 页面组件 ---------- */
export default function ProfilePage() {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isGithubUser, setIsGithubUser] = useState(false);
  const [githubName, setGithubName] = useState("");
  const [activeTab, setActiveTab] = useState<
    "info" | "inventory" | "ender" | "stats" | "achievements"
  >("info");
  // 皮肤预览来源：官服（正版 UUID）或 LittleSkin（按角色名查）
  const [skinSource, setSkinSource] = useState<"auto" | "littleskin">("auto");
  const [littleSkinInput, setLittleSkinInput] = useState("");
  const [littleSkinName, setLittleSkinName] = useState("");
  const router = useRouter();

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

  const handleLogout = async () => {
    // 清除前端显示态
    document.cookie = "mc_user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    // 清除服务端 HttpOnly 签名会话 cookie
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // 忽略网络错误，前端态已清理
    }
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-foreground/3 opacity-70 blur-3xl" />
          <div className="absolute right-10 bottom-20 h-80 w-80 rounded-full bg-foreground/3 opacity-70 blur-3xl" />
        </div>
        <main className="relative z-10 flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2Icon className="h-8 w-8 animate-spin text-foreground/60" />
            <p className="text-sm text-muted-foreground">加载中...</p>
          </div>
        </main>
      </div>
    );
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
        <div className="rounded-xl border border-foreground/8 bg-card p-6 shadow-sm backdrop-blur-md">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-lg font-bold text-foreground">
              <PackageIcon className="h-5 w-5 text-foreground/60" />
              {showArmor ? "背包物品" : "末影箱物品"}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({items.length})
              </span>
            </h3>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground select-none">
              <Switch
                checked={showDataComponents}
                onCheckedChange={setShowDataComponents}
                aria-label="显示数据组件"
              />
              显示数据组件
            </label>
          </div>

          {showArmor && (
            <div className="mb-4 flex items-center gap-2">
              {[39, 38, 37, 36].map((slot) => (
                <ItemSlot
                  key={`armor-${slot}`}
                  item={getItemBySlotLocal(slot)}
                  showDataComponents={showDataComponents}
                  onInspect={setInspectItem}
                />
              ))}
              <div className="w-4" />
              <ItemSlot
                key="offhand"
                item={getItemBySlotLocal(40)}
                showDataComponents={showDataComponents}
                onInspect={setInspectItem}
              />
            </div>
          )}

          <div className="mb-4 grid grid-cols-9 gap-1">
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

          <div className="grid grid-cols-9 gap-1">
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
            <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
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
      <div className="rounded-xl border border-foreground/8 bg-card p-6 shadow-sm backdrop-blur-md">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold text-foreground">
            <UserIcon className="h-5 w-5 text-foreground/60" />
            统计信息
          </h3>
          {totalDone !== null && (
            <span className="text-sm text-muted-foreground">
              累计统计项总计数：{formatNumber(totalDone)}
            </span>
          )}
        </div>

        {categories.length === 0 ? (
          <div className="text-sm text-muted-foreground">暂无统计数据</div>
        ) : (
          <>
            {/* 统计子选项卡：按分类 */}
            <div className="mb-6 flex flex-wrap gap-2">
              {categories.map(([category, entries]) => {
                const label = STAT_CATEGORY_LABELS[category] ?? category;
                const count = Object.keys(entries ?? {}).length;
                const active = category === currentCat;
                return (
                  <button
                    key={category}
                    onClick={() => selectCat(category)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-foreground text-background"
                        : "bg-secondary text-foreground/70 hover:bg-secondary/70"
                    }`}
                  >
                    {label}
                    <span
                      className={`ml-1.5 text-xs ${active ? "text-background/70" : "text-muted-foreground"}`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 排序方式 */}
            {currentCat && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs text-muted-foreground">排序：</span>
                {[
                  { key: "value_desc", label: "数值 ↓" },
                  { key: "value_asc", label: "数值 ↑" },
                  { key: "name_asc", label: "名称 A→Z" },
                  { key: "name_desc", label: "名称 Z→A" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => {
                      setSortMode(opt.key as SortMode);
                      setPage(0);
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      sortMode === opt.key
                        ? "bg-foreground text-background"
                        : "bg-secondary text-foreground/70 hover:bg-secondary/70"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {/* 当前分类内容 + 分页 */}
            {currentCat && (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {pageItems.map(([id, val]) => {
                    const name = displayName(id);
                    return (
                      <div key={id} className="rounded-lg bg-secondary/40 p-3">
                        <p className="truncate text-xs text-muted-foreground" title={id}>
                          {name}
                        </p>
                        <p className="mt-1 text-lg font-bold text-foreground">
                          {formatStatValue(id, val as number)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="mt-6 flex items-center justify-center gap-4">
                    <button
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      disabled={safePage === 0}
                      className="rounded-md bg-secondary px-3 py-1.5 text-sm text-foreground/70 hover:bg-secondary/70 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      上一页
                    </button>
                    <span className="text-sm text-muted-foreground">
                      {safePage + 1} / {totalPages}
                    </span>
                    <button
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      disabled={safePage >= totalPages - 1}
                      className="rounded-md bg-secondary px-3 py-1.5 text-sm text-foreground/70 hover:bg-secondary/70 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      下一页
                    </button>
                  </div>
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
      <div className="rounded-xl border border-foreground/8 bg-card p-6 shadow-sm backdrop-blur-md">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-lg font-bold text-foreground">
            <UserIcon className="h-5 w-5 text-foreground/60" />
            成就 / 进度
          </h3>
          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground select-none">
              <input
                type="checkbox"
                checked={onlyDone}
                onChange={(e) => {
                  setOnlyDone(e.target.checked);
                  setPage(0);
                }}
                className="accent-foreground"
              />
              仅看已完成
            </label>
            <span className="text-sm text-muted-foreground">
              已完成 {doneCount} / {total}
              {hiddenCount > 0 && (
                <span className="ml-2 text-xs">（已隐藏 {hiddenCount} 项其他进度）</span>
              )}
            </span>
          </div>
        </div>

        {total === 0 ? (
          <div className="text-sm text-muted-foreground">暂无成就数据</div>
        ) : pageItems.length === 0 ? (
          <div className="text-sm text-muted-foreground">没有符合条件的成就</div>
        ) : (
          <>
            <div className="grid gap-2 sm:grid-cols-2">
              {pageItems.map(([id, v]) => (
                <div
                  key={id}
                  className={`flex items-center gap-3 rounded-lg border p-3 ${
                    v?.done
                      ? "border-foreground/8 bg-secondary/40"
                      : "border-destructive/10 bg-destructive/5"
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      v?.done ? "bg-green-500" : "bg-muted-foreground/30"
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className="block truncate text-sm text-foreground/80"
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

            <div className="mt-6 flex items-center justify-center gap-4">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={safePage === 0}
                className="rounded-md bg-secondary px-3 py-1.5 text-sm text-foreground/70 hover:bg-secondary/70 disabled:cursor-not-allowed disabled:opacity-40"
              >
                上一页
              </button>
              <span className="text-sm text-muted-foreground">
                {safePage + 1} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={safePage >= totalPages - 1}
                className="rounded-md bg-secondary px-3 py-1.5 text-sm text-foreground/70 hover:bg-secondary/70 disabled:cursor-not-allowed disabled:opacity-40"
              >
                下一页
              </button>
            </div>
          </>
        )}

        <details className="mt-6 border-t border-border/60 pt-3 text-xs text-muted-foreground">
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

  const tabs: { id: typeof activeTab; label: string }[] = [
    { id: "info", label: "基础信息" },
    { id: "inventory", label: "背包" },
    { id: "ender", label: "末影箱" },
    { id: "stats", label: "统计信息" },
    { id: "achievements", label: "成就" },
  ];

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-foreground/3 opacity-70 blur-3xl" />
        <div className="absolute right-10 bottom-20 h-80 w-80 rounded-full bg-foreground/3 opacity-70 blur-3xl" />
      </div>

      <main className="relative z-10 mx-auto max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground md:text-4xl">个人中心</h1>
          <p className="mt-1 text-sm text-muted-foreground">查看你的账号信息</p>
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-destructive/5 px-4 py-3 text-sm text-destructive/80 shadow-sm">
            {error}
          </div>
        )}

        {isGithubUser && (
          <div className="mb-6 rounded-xl border border-foreground/8 bg-card p-8 shadow-sm backdrop-blur-md">
            <div className="flex items-center gap-5">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-foreground text-3xl font-bold text-background shadow-sm">
                {githubName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold text-foreground">{githubName}</h2>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-foreground/70">
                  通过 GitHub 登录
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="ml-auto hidden shrink-0 items-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm text-foreground/70 hover:bg-secondary/70 sm:inline-flex"
              >
                <LogOutIcon className="h-4 w-4" />
                退出登录
              </button>
            </div>
            <div className="mt-6 flex items-start gap-3 rounded-lg bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
              <svg
                className="mt-0.5 h-5 w-5 shrink-0 text-foreground/50"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p>
                该账号由 GitHub 登录，与 Minecraft 游戏账号体系相互独立，
                <span className="font-medium text-foreground/80">无法查询游戏资料</span>
                （如背包、统计、成就等）。如需查看游戏数据，请使用 Minecraft 用户名和密码登录。
              </p>
            </div>
          </div>
        )}

        {userInfo && (
          <>
            {/* 顶部常驻：头像 + 用户名 */}
            <div className="mb-6 rounded-xl border border-foreground/8 bg-card p-6 shadow-sm backdrop-blur-md">
              <div className="flex items-center gap-5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-foreground text-3xl font-bold text-background shadow-sm">
                  {userInfo.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-xl font-bold text-foreground">{userInfo.name}</h2>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-foreground/70">
                      <ShieldIcon className="h-3 w-3" />
                      普通用户
                    </span>
                    {userInfo.ban && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-3 py-1 text-xs font-medium text-destructive">
                        <BanIcon className="h-3 w-3" />
                        已封禁
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      注册 {getDaysSince(userInfo.createdAt)} 天
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="ml-auto hidden shrink-0 items-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm text-foreground/70 hover:bg-secondary/70 sm:inline-flex"
                >
                  <LogOutIcon className="h-4 w-4" />
                  退出登录
                </button>
              </div>

              {/* 选项卡导航 */}
              <div className="mt-6 grid grid-cols-3 gap-2 border-t border-foreground/5 pt-4 sm:grid-cols-5">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? "bg-foreground text-background"
                        : "bg-secondary text-foreground/70 hover:bg-secondary/70"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 选项卡内容 */}
            {activeTab === "info" && (
              <div className="rounded-xl border border-foreground/8 bg-card p-6 shadow-sm backdrop-blur-md">
                <div className="mb-6 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-foreground">
                    <UserIcon className="h-5 w-5 text-foreground/60" />
                    基本信息
                  </h3>
                </div>

                {/* 双栏：电脑端左信息、右皮肤；手机端单栏（信息在上、皮肤在下） */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
                  {/* 左栏：基础信息 */}
                  <div className="space-y-4">
                    {[
                      ["用户名", userInfo.name],
                      ["UUID", userInfo.uuid],
                      ["最后登录 IP", userInfo.ip],
                      ["最后登录地点", userInfo.ipLocation],
                      ["注册时间", formatTime(userInfo.createdAt)],
                      [
                        "最后登录",
                        <>
                          <span>{getRelativeTime(userInfo.lastActive)}</span>
                          <p className="text-xs text-muted-foreground/70">
                            {formatTime(userInfo.lastActive)}
                          </p>
                        </>,
                      ],
                    ].map(([label, value], idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between border-b border-foreground/5 py-3"
                      >
                        <span className="text-sm text-muted-foreground">{label}</span>
                        <span className="text-sm font-medium text-foreground/80">{value}</span>
                      </div>
                    ))}
                    {(() => {
                      const extracted = extractTotalExpFromNbt(userInfo.nbt);
                      if (extracted === undefined) {
                        return <div className="pt-3 text-sm text-muted-foreground">无经验数据</div>;
                      }
                      const totalExp = Number(extracted);
                      if (Number.isNaN(totalExp)) {
                        return <div className="pt-3 text-sm text-muted-foreground">无经验数据</div>;
                      }
                      const level = getLevelByTotalExp(totalExp);
                      return (
                        <div className="border-b border-foreground/5">
                          <div className="flex items-center justify-between py-3 text-sm text-muted-foreground">
                            <span>经验等级：</span>
                            <span className="font-medium text-foreground/80">{level}</span>
                            <span>总经验：</span>
                            <span className="font-medium text-foreground/80">
                              {formatNumber(totalExp)}
                            </span>
                          </div>
                        </div>
                      );
                    })()}

                    {/* QQ */}
                    <div className="flex items-center justify-between border-b border-foreground/5 py-3">
                      <span className="text-sm text-muted-foreground">QQ 绑定</span>
                      {userInfo.qq ? (
                        <div className="flex items-center gap-3">
                          <img
                            src={`https://q.qlogo.cn/g?b=qq&nk=${userInfo.qq.uuid}&s=640`}
                            alt="QQ头像"
                            className="h-8 w-8 rounded-full border border-foreground/10"
                            onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
                          />
                          <div className="text-right">
                            <span className="text-sm font-medium text-foreground/80">
                              {userInfo.qq.name || userInfo.qq.uuid}
                            </span>
                            <p className="text-xs text-muted-foreground/70">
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
                        className={`text-sm font-medium ${
                          userInfo.ban ? "text-destructive" : "text-foreground/60"
                        }`}
                      >
                        {userInfo.ban ? "已封禁" : "正常"}
                      </span>
                    </div>
                  </div>

                  {/* 右栏：3D 皮肤预览（电脑端在右侧，手机端自动落到底部） */}
                  <div className="flex justify-center md:sticky md:top-6 md:justify-start">
                    <div className="rounded-xl border border-foreground/8 bg-linear-to-b from-secondary/30 to-transparent p-4">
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
                      <div className="mt-3 flex items-center justify-center gap-1 rounded-lg bg-secondary/60 p-1 text-xs">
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
                            className={`flex-1 rounded-md px-2 py-1.5 font-medium transition-colors ${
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
                            className="min-w-0 flex-1 rounded-md border border-foreground/10 bg-background px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:border-foreground/20 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setLittleSkinName(littleSkinInput.trim())}
                            className="shrink-0 rounded-md bg-foreground px-2.5 py-1 text-xs font-medium text-background transition-opacity hover:opacity-85"
                          >
                            查看
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <AiDataConsent />
              </div>
            )}

            {activeTab === "inventory" && <InventoryPanel items={userInfo.inventory} showArmor />}

            {activeTab === "ender" && <InventoryPanel items={userInfo.enderItems} />}

            {activeTab === "stats" && <StatsPanel />}

            {activeTab === "achievements" && <AchievementsPanel />}

            {/* 移动端退出登录按钮 */}
            <button
              onClick={handleLogout}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm text-foreground/70 hover:bg-secondary/70 sm:hidden"
            >
              <LogOutIcon className="h-4 w-4" />
              退出登录
            </button>
          </>
        )}
      </main>
    </div>
  );
}
