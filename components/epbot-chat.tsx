"use client";
import { useEffect, useRef, useState, memo, useMemo, type ComponentPropsWithoutRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import {
  Send,
  Plus,
  Trash2,
  Menu,
  X,
  Edit2,
  Check,
  X as XIcon,
  Search,
  AlertCircle,
  ChevronLeft,
  Minimize2,
  MessageCircle,
  RotateCw,
  Brain,
  ChevronDown,
  Copy,
  Volume2,
  Square,
  Download,
  Upload,
  ShieldCheck,
  Sparkles,
  Clock,
  Server,
  Package,
  Backpack,
  Coffee,
  Users,
} from "lucide-react";
import { ModelIcon } from "@/components/model-icon";
import { MODEL_CHANNELS, type ModelChannelId } from "@/lib/model-channels";
import { fetchEventSource } from "@microsoft/fetch-event-source";
import { cn } from "@/lib/utils";
import { speech, markdownToPlainText } from "@/lib/speech";
import { WidgetTag } from "@/components/epbot-widgets";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * 直接渲染模型输出的 Markdown（含独立行的 <widget> 标签）。
 *
 * 关键修复：之前直接把 <widget> 交给 rehype-raw 当 HTML 解析，未知标签在
 * 解析/映射阶段极易把标签之后的文本一起"吞掉"（表现为卡片后面的回答看不到）。
 * 这里改用占位符法：先把每个 <widget .../> 替换成唯一占位 token，让
 * react-markdown 完全不碰它；渲染时再用自定义 `p` 组件把 token 还原成卡片。
 * 这样 widget 绝不会干扰周围文本，后续内容 100% 保留。
 */
/**
 * 分段渲染：在交给 ReactMarkdown 之前，先把文本按自闭合 `<widget .../>`
 * 切成交替的「文本段 / widget 段」。文本段走 ReactMarkdown（卡片绝不会被
 * markdown 解析破坏），widget 段直接渲染成真实 <WidgetTag/> 节点。
 *
 * 之前用 \u0000 占位 token 放进 markdown 文本节点，再靠自定义 `p` 组件还原。
 * 但一旦标签被 markdown 解析到非 <p> 容器（代码块、列表项、或当作裸 HTML），
 * token 就会漏成裸文字 \u0000WIDGET0\u0000。分段法彻底消除这个风险：
 * widget 根本不进入 markdown，也就不可能漏出占位符。
 */
const WidgetsWithText = memo(function WidgetsWithText({
  text,
  onClarification,
  askDisabled = false,
}: {
  text: string;
  onClarification?: (payload: string) => void;
  askDisabled?: boolean;
}) {
  const segments = useMemo(() => {
    const out: { type: "md" | "widget"; value: string }[] = [];
    // 匹配独占一行或内联的自闭合 widget 标签（允许前后空白/换行）。
    const re = /<widget\b[^>]*?\/>/g;
    let last = 0;
    let mm: RegExpExecArray | null;
    while ((mm = re.exec(text)) !== null) {
      if (mm.index > last) {
        out.push({ type: "md", value: text.slice(last, mm.index) });
      }
      out.push({ type: "widget", value: mm[0] });
      last = re.lastIndex;
    }
    if (last < text.length) {
      out.push({ type: "md", value: text.slice(last) });
    }
    return out;
  }, [text]);

  return (
    <>
      {segments.map((seg, i) =>
        seg.type === "widget" ? (
          <WidgetTag
            key={`w-${i}`}
            {...parseWidgetAttrs(seg.value)}
            onClarification={onClarification}
            widgetDisabled={askDisabled}
          />
        ) : (
          <ReactMarkdown
            key={`md-${i}`}
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={
              {
                a: ({ href, ...props }: ComponentPropsWithoutRef<"a">) => {
                  if (!href) return <a {...props} />;
                  const encodedUrl = encodeURIComponent(href);
                  return (
                    <a
                      href={`/ai_link?url=${encodedUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      {...props}
                    />
                  );
                },
              } as unknown as Components
            }
          >
            {seg.value}
          </ReactMarkdown>
        ),
      )}
    </>
  );
});

/** Parse <widget name="x" foo="bar" /> into a props object. */
function parseWidgetAttrs(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /(\w+)\s*=\s*"([^"]*)"/g;
  let mm: RegExpExecArray | null;
  while ((mm = re.exec(tag))) {
    attrs[mm[1]] = mm[2];
  }
  return attrs;
}

/** 询问卡片标签：必须位于回复最后，其后任何文本都不渲染 */
const ASK_TAG_RE = /<widget\b[^>]*\bname=["']ask["'][^>]*\/>/i;

function cutAfterAskTag(text: string): string {
  const m = ASK_TAG_RE.exec(text);
  return m ? text.slice(0, m.index + m[0].length) : text;
}

/**
 * Streaming helper: hide widget tags that haven't fully arrived yet.
 * A complete self-closing tag `<widget ... />` is left intact so it can be
 * rendered by WidgetsWithText. An incomplete one (e.g. `<widget name="server_`)
 * is replaced with a neutral placeholder so it doesn't show as raw text or a
 * broken card mid-stream.
 */
function hideIncompleteWidget(text: string): string {
  return text.replace(/<widget\b[\s\S]*?$/m, (m) => (/\/>\s*$/.test(m) ? m : "▦ "));
}

const getCookie = (name: string): string | null => {
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : null;
};

const formatTime = (timestamp: number) => {
  return new Date(timestamp).toLocaleString("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatSessionTime = (timestamp: number): string => {
  const d = new Date(timestamp);
  const now = new Date();
  const hhmm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return d.toDateString() === now.toDateString()
    ? hhmm
    : `${d.getMonth() + 1}/${d.getDate()} ${hhmm}`;
};

export interface EPBotChatProps {
  isOpen: boolean;
  onClose?: () => void;
  className?: string;
}

type MessageRole = "user" | "assistant";
type Message = {
  role: MessageRole;
  content: string;
  timestamp: number;
  senderName: string;
  failed?: boolean;
  /** 失败是否属于服务端问题；false（403/429 等请求侧问题）时不展示链路自检 */
  serverSideFailed?: boolean;
  /** 等待 AI 处理的时长（毫秒）：从发起请求到收到第一段内容 */
  waitMs?: number;
  /** 本次请求使用的模型，自检时据此选代理路径 */
  model?: string;
};

interface Session {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
}

interface Model {
  id: string;
  name: string;
  owned_by: string;
  object?: string;
  created?: number;
  recommended?: boolean;
  /** 推荐优先级：>=0 时越小越优先，-1 表示不推荐 */
  rank?: number;
  size?: string;
  /** 付费平台模型，列表里显示「付费」标识 */
  paid?: boolean;
  /** 付费共享额度提示 */
  quotaNote?: string;
  /** 实际调用渠道 */
  channel?: ModelChannelId | null;
}

function ChannelBadge({ channel }: { channel?: ModelChannelId | null }) {
  if (!channel) return null;
  const info = MODEL_CHANNELS[channel];
  return (
    <span
      title={`供应商：${info.label} · ${info.description}`}
      className="inline-flex items-center gap-1 rounded-md border border-foreground/10 bg-secondary px-1.5 py-0.5 text-[11px] font-normal text-muted-foreground"
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", info.dotClass)} />
      {info.short}
    </span>
  );
}

const STORAGE_KEY = "epbot_sessions";
const CURRENT_SESSION_KEY = "epbot_current_session_id";
const SELECTED_MODEL_KEY = "epbot_selected_model";
const DEEP_THINKING_KEY = "epbot_deep_thinking";
const MAX_STORAGE_PERCENT = 0.9;
const MAX_CONTEXT_MESSAGES = 25;
const DEFAULT_MODEL_ID = "Qwen3.8-Flash-Next";
// 推荐模型：按「厂商 + 家族」匹配，版本号一律用 \d+ 通配，上游升级版本号后仍然有效。
//
// 历史教训（2026-10 排查）：这里原先写死了具体版号（grok-4.6 / glm-5.2 / gpt-5.6 …），
// 而注释还留着「根据 futureppo 实际可用模型」—— 上游换成新供应商后整套白名单大面积失配，
// grok-4.7 / glm-5.3 / kimi-k3 / gemini-3.1-pro 这些新旗舰全都不在推荐里。
// 所以现在只按家族匹配，版本交给上游自己演进。
//
// 数组顺序 = 推荐优先级（越靠前越优先），同时决定「推荐优先」排序时的先后。
const RECOMMENDED_PATTERNS: RegExp[] = [
  /(?:^|\/)grok-4(?:\.\d+)?$/i, // xAI Grok 旗舰（4.x 全系列）
  /(?:^|\/)gemini-\d+(?:\.\d+)?-(?:pro|flash)/i, // Google Gemini Pro / Flash 档
  /gpt-5(?:\.\d+)?/i, // OpenAI GPT-5 系列
  /(?:^|\/)glm-\d+(?:\.\d+)?$/i, // 智谱 GLM 旗舰
  /kimi-k\d+(?:\.\d+)?$/i, // 月之暗面 Kimi K 系列
  /deepseek-v4(?:\.\d+)?-(?:pro|flash)/i, // DeepSeek V4 主力
  /nemotron-3(?:\.\d+)?-(?:ultra|super)/i, // NVIDIA Nemotron 大模型
  /gpt-oss-(?:20|120)b/i, // 开源 GPT-OSS
  /mistral-large/i, // Mistral Large
  /yi-large/i, // 零一万物
  /qwen3-(?:30b-a3b|14b|3\.5-2b)/i, // 通义千问主力档
  /llama-4-maverick/i, // Meta Llama 4 旗舰
  /minimax-m\d+/i, // MiniMax
  /grok-chat-(?:fast|expert)/i, // Grok 快速 / 专家档
];

// 一票否决：命中即不推荐（轻量档、预览/实验档、专用分支）。
// 注意 flash / fast 这类「快速档」仍算推荐，只排除 lite 及更弱的档位。
const NOT_RECOMMENDED_PATTERNS: RegExp[] = [
  /-lite\b/i,
  /-nano\b/i,
  /-tiny\b/i,
  /preview/i,
  /-codex\b/i,
  /-sol\b/i,
  /-terra\b/i,
  /-luna\b/i,
  /-base\b/i,
];

const extractModelSize = (id: string): string => {
  // 支持小数（如 deepseek-coder-6.7b）与 xN 形式（如 mixtral-8x22b 取 22B）；
  // 末尾加 (?![a-z0-9]) 避免把版号当成参数量（如 granite-3.0-3b 应取 3B 而不是 3.0）。
  const matches = id.match(/(\d+(?:\.\d+)?)\s*b(?![a-z0-9])/i);
  return matches ? `${matches[1]}B` : "";
};

/**
 * 返回推荐优先级：>= 0 表示推荐（越小越优先），-1 表示不推荐。
 * 先看一票否决，再看家族白名单。
 */
const getModelRank = (modelId: string): number => {
  if (NOT_RECOMMENDED_PATTERNS.some((re) => re.test(modelId))) return -1;
  return RECOMMENDED_PATTERNS.findIndex((re) => re.test(modelId));
};

/**
 * 已知供应商 / 模型家族白名单。
 * 判定标准：/api/ai/models 返回的 owned_by（去除 OpenRouter 别名前缀 ~）或模型 ID
 * 命中下列任一已知供应商/家族标识，视为「已知供应商」；否则为「未知供应商」。
 * 适用范围：仅 EPBot 前端模型选择面板（加载与筛选阶段隐藏），
 * 不影响服务端 /api/ai/models 列表与 /api/ai/chat 的模型白名单校验。
 */
const KNOWN_VENDOR_PATTERNS: RegExp[] = [
  /qwen|通义/i,
  /deepseek/i,
  /minimax/i,
  /zhipu|glm|thudm|z-ai/i,
  /stepfun|step-5/i,
  /agnes/i,
  /prime-intellect|intellect/i,
  /recursive|flint/i,
  /scaledown|toolcall/i,
  /liquid|lfm-/i,
  /particle-ai|particle/i,
  /nvidia|nemotron/i,
  /google|gemma|gemini/i,
  /openai|gpt-oss|gpt-\d/i,
  /x-ai|xai|grok/i,
  /meta|llama/i,
  /mistral|mixtral/i,
  /moonshot|kimi/i,
  /01-ai|yi-large/i,
  /sensenova|spark|iflytek/i,
  /tencent|hunyuan/i,
  /baichuan|internlm/i,
  /amazon|nova-/i,
  /anthropic|claude/i,
  /cohere|command/i,
  /microsoft|phi-\d/i,
  /ibm|granite/i,
  /perplexity|sonar/i,
  /xingchenagi|xing4/i,
];

const isKnownVendor = (model: { id?: string; owned_by?: string }): boolean => {
  const vendor = (model.owned_by || "").trim().replace(/^~/, "").toLowerCase();
  const id = (model.id || "").trim().replace(/^~/, "").toLowerCase();
  return KNOWN_VENDOR_PATTERNS.some((re) => re.test(vendor) || re.test(id));
};

const BACKUP_FORMAT = "epbot-chat-backup";
const BACKUP_VERSION = 1;
const MAX_IMPORT_SESSIONS = 500;
const MAX_IMPORT_BYTES = 4 * 1024 * 1024;

/** 导出全部非空对话为 JSON 文件 */
function downloadChatBackup(sessions: Session[]): void {
  const payload = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    sessions,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const d = new Date();
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  a.href = url;
  a.download = `epbot-chat-${date}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** 解析并清洗导入的对话文件，接受本工具导出格式或纯 Session[] */
function parseChatBackup(text: string): Session[] {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("文件不是有效的 JSON");
  }
  const rawSessions = Array.isArray(json)
    ? json
    : json && typeof json === "object" && Array.isArray((json as { sessions?: unknown }).sessions)
      ? (json as { sessions: unknown[] }).sessions
      : null;
  if (!rawSessions) throw new Error("未找到对话数据（sessions）");
  if (rawSessions.length > MAX_IMPORT_SESSIONS) {
    throw new Error(`对话数量超过 ${MAX_IMPORT_SESSIONS} 个`);
  }

  return rawSessions.map((item, idx) => {
    if (!item || typeof item !== "object") throw new Error(`第 ${idx + 1} 个对话格式错误`);
    const s = item as Record<string, unknown>;
    const rawMessages = Array.isArray(s.messages) ? s.messages : [];
    const messages: Message[] = rawMessages
      .map((m) => {
        if (!m || typeof m !== "object") return null;
        const msg = m as Record<string, unknown>;
        if ((msg.role !== "user" && msg.role !== "assistant") || typeof msg.content !== "string") {
          return null;
        }
        return {
          role: msg.role,
          content: msg.content,
          timestamp: typeof msg.timestamp === "number" ? msg.timestamp : Date.now(),
          senderName: typeof msg.senderName === "string" ? msg.senderName : "",
          ...(typeof msg.waitMs === "number" ? { waitMs: msg.waitMs } : {}),
          ...(typeof msg.model === "string" ? { model: msg.model } : {}),
        };
      })
      .filter((m): m is Message => m !== null);
    return {
      id: typeof s.id === "string" && s.id ? s.id : crypto.randomUUID(),
      title: typeof s.title === "string" && s.title ? s.title : "导入的对话",
      messages,
      createdAt: typeof s.createdAt === "number" ? s.createdAt : Date.now(),
    };
  });
}

const getStorageUsagePercent = (): number => {
  try {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        const value = localStorage.getItem(key) || "";
        total += (key.length + value.length) * 2;
      }
    }
    const quota = 5 * 1024 * 1024;
    return total / quota;
  } catch {
    return 0;
  }
};

/** 侧边栏会话按时间分组（DeepSeek / 豆包风格） */
const SESSION_GROUP_LABELS = ["今天", "昨天", "7 天内", "30 天内", "更早"] as const;
type SessionGroupLabel = (typeof SESSION_GROUP_LABELS)[number];
function groupSessions(sessions: Session[]): { label: SessionGroupLabel; items: Session[] }[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfYesterday = startOfToday.getTime() - day;
  const buckets = new Map<SessionGroupLabel, Session[]>();
  for (const s of [...sessions].sort((a, b) => b.createdAt - a.createdAt)) {
    const label: SessionGroupLabel =
      s.createdAt >= startOfToday.getTime()
        ? "今天"
        : s.createdAt >= startOfYesterday
          ? "昨天"
          : now - s.createdAt < 7 * day
            ? "7 天内"
            : now - s.createdAt < 30 * day
              ? "30 天内"
              : "更早";
    const list = buckets.get(label) ?? [];
    list.push(s);
    buckets.set(label, list);
  }
  return SESSION_GROUP_LABELS.filter((label) => buckets.has(label)).map((label) => ({
    label,
    items: buckets.get(label)!,
  }));
}

/** 空对话欢迎页的快捷提问，图标与问题语义对应 */
const QUICK_PROMPTS = [
  { label: "服务器怎么进？", prompt: "服务器地址是什么？怎么进服？", icon: Server },
  {
    label: "推荐哪个整合包？",
    prompt: "推荐哪个版本的官方整合包？",
    highlight: true,
    icon: Package,
  },
  { label: "我的背包里有什么？", prompt: "我的背包里有什么？", icon: Backpack },
  { label: "需要哪个 Java 版本？", prompt: "下载客户端需要哪个 Java 版本？", icon: Coffee },
  { label: "服务器在线人数", prompt: "服务器现在有多少人在线？", icon: Users },
  { label: "客服支持时间", prompt: "客服支持时间是什么时候？", icon: Clock },
];

const generateTitle = (messages: Message[]): string => {
  const firstUserMsg = messages.find((m) => m.role === "user")?.content || "";
  return firstUserMsg.slice(0, 20) + (firstUserMsg.length > 20 ? "…" : "") || "新对话";
};

// ---- 思考块解析 -----------------------------------------------------------
// 模型可能用两种格式输出推理过程：
//   1. `<thinking>...</thinking>` —— 提示词要求的标准格式
//   2. `<think>...</think>` —— 部分模型（DeepSeek-R1 / Qwen 等）的原生格式，不遵循提示词
// 两种都解析成可折叠的「思考区」，并正确处理流式中间态（闭合标签还没到达）。
const THINKING_TAGS: { open: string; close: string }[] = [
  { open: "<thinking>", close: "</thinking>" },
  { open: "\u003cthink\u003e", close: "\u003c/think\u003e" },
];

type ParsedThinking = {
  thinking: string;
  answer: string;
  /** false while streaming inside an unclosed thinking block */
  thinkingDone: boolean;
};

const parseThinking = (content: string): ParsedThinking => {
  const trimmed = content.trimStart();
  const lower = trimmed.toLowerCase();
  const tag = THINKING_TAGS.find((t) => lower.startsWith(t.open));
  if (!tag) {
    // Streaming edge case: we only received a partial opening tag (e.g. "<think"
    // or "<thi"). Hide it instead of flashing raw tag text.
    if (trimmed.length > 0 && THINKING_TAGS.some((t) => t.open.startsWith(lower))) {
      return { thinking: "", answer: "", thinkingDone: false };
    }
    return { thinking: "", answer: content, thinkingDone: true };
  }
  const rest = trimmed.slice(tag.open.length);
  const closeIdx = rest.toLowerCase().indexOf(tag.close);
  if (closeIdx === -1) {
    // Opening tag seen, closing tag not yet streamed in.
    return { thinking: rest.trim(), answer: "", thinkingDone: false };
  }
  return {
    thinking: rest.slice(0, closeIdx).trim(),
    answer: rest.slice(closeIdx + tag.close.length).replace(/^\s+/, ""),
    thinkingDone: true,
  };
};

// Remove thinking blocks before sending history back to the model, so the
// context window is not wasted on old reasoning traces.
const stripThinking = (content: string): string => {
  const stripped = content
    .replace(/<thinking>[\s\S]*?<\/thinking>\s*/gi, "")
    .replace(/\u003cthink\u003e[\s\S]*?\u003c\/think\u003e\s*/gi, "")
    .trim();
  return stripped || content;
};

// Collapsible reasoning section rendered above the assistant answer.
const ThinkingBlock = ({ thinking, streaming }: { thinking: string; streaming: boolean }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="not-prose mb-2.5 overflow-hidden rounded-lg border border-border/60 bg-secondary/30 text-xs">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-muted-foreground transition-colors duration-200 hover:text-foreground"
      >
        <Brain className={cn("h-3.5 w-3.5 shrink-0", streaming && "animate-pulse text-primary")} />
        <span className="font-medium">{streaming ? "思考中…" : "已完成思考"}</span>
        <ChevronDown
          className={cn(
            "ml-auto h-3.5 w-3.5 shrink-0 transition-transform duration-200",
            expanded && "rotate-180",
          )}
        />
      </button>
      {(expanded || streaming) && thinking && (
        <div className="border-t border-border/40 px-3 pt-2 pb-2.5 leading-relaxed whitespace-pre-wrap text-muted-foreground/90">
          {thinking}
        </div>
      )}
    </div>
  );
};

// Animated "EPBot is typing" indicator shown in the empty assistant bubble
// while a response is being generated (waiting for the first token).
const TypingIndicator = () => (
  <div className="flex items-center gap-1.5 py-2" aria-label="EPBot 正在输入">
    {[0, 1, 2].map((i) => (
      <span
        key={i}
        className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/60"
        style={{ animationDelay: `${i * 0.15}s` }}
      />
    ))}
  </div>
);

/** 链路自检的一层 */
type HealthLayer = { id: string; label: string; ok: boolean };

/** 自检结果短时缓存：同一次故障里多条失败消息不必重复探测 */
const HEALTH_CACHE_TTL = 30_000;
/** 按模型分别缓存：普通代理与付费平台是两条不同的链路 */
const healthCache = new Map<string, { at: number; layers: HealthLayer[] }>();

/**
 * AI 链路自检指示器：在失败消息下方展示「断在哪一层」。
 * 探测由 /api/ai/health 在服务端完成，这里只负责展示。
 */
const AiHealthBoard = ({ model }: { model?: string }) => {
  const [layers, setLayers] = useState<HealthLayer[] | null>(null);
  const [probeFailed, setProbeFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const cacheKey = model || "default";
    const cached = healthCache.get(cacheKey);
    if (cached && Date.now() - cached.at < HEALTH_CACHE_TTL) {
      setLayers(cached.layers);
      return;
    }
    fetch(`/api/ai/health?model=${encodeURIComponent(model ?? "")}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { layers?: HealthLayer[] }) => {
        if (!Array.isArray(data.layers)) throw new Error("响应格式异常");
        healthCache.set(cacheKey, { at: Date.now(), layers: data.layers });
        if (alive) setLayers(data.layers);
      })
      .catch(() => {
        if (alive) setProbeFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [model]);

  // 第一个不通的层就是断点。前两层恒为 true，所以断点只可能落在
  // 代理层（普通模型=代理服务器，付费模型=付费平台）/ 上游服务 上。
  const broken = layers?.find((layer) => !layer.ok);
  const summary = broken ? `断点在「${broken.label}」` : "";

  return (
    <div className="mt-1 flex flex-col gap-1 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-muted-foreground/60">链路自检</span>
        {probeFailed ? (
          <span className="text-muted-foreground/60">探测失败</span>
        ) : !layers ? (
          <span className="text-muted-foreground/60">探测中…</span>
        ) : (
          layers.map((layer) => (
            <span
              key={layer.id}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5",
                layer.ok
                  ? "bg-secondary text-muted-foreground"
                  : "bg-destructive/10 font-medium text-destructive",
              )}
            >
              {layer.label}
              {layer.ok ? <Check className="h-3 w-3" /> : <XIcon className="h-3 w-3" />}
            </span>
          ))
        )}
      </div>
      {summary && (
        <span className="flex items-center gap-1 text-muted-foreground/60">
          <AlertCircle className="h-3 w-3" />
          {summary}
        </span>
      )}
    </div>
  );
};

export const EPBotChat = ({ isOpen, onClose, className }: EPBotChatProps) => {
  const reduceMotion = useReducedMotion();
  const viewTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: "easeOut" as const };
  const viewExit = reduceMotion ? { duration: 0 } : { duration: 0.15, ease: "easeIn" as const };
  const [sessions, setSessions] = useState<Session[]>([]);
  /** null = 未登录；true/false = 已登录且已/未授权 AI 读取玩家数据 */
  const [aiConsent, setAiConsent] = useState<boolean | null>(null);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");
  const [toast, setToast] = useState("");
  const [models, setModels] = useState<Model[]>([]);
  const [filteredModels, setFilteredModels] = useState<Model[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [deepThinking, setDeepThinking] = useState(true);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [showModelPanel, setShowModelPanel] = useState(false);
  const [modelPopoverPos, setModelPopoverPos] = useState<{
    left: number;
    top?: number;
    bottom?: number;
    maxHeight: number;
  } | null>(null);
  const [modelSearchQuery, setModelSearchQuery] = useState("");
  const [sessionSearchQuery, setSessionSearchQuery] = useState("");
  const [modelSortBy, setModelSortBy] = useState<"recommended" | "name" | "size">("recommended");
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const currentSessionIdRef = useRef(currentSessionId);
  const loadingRef = useRef(loading);
  const messagesRef = useRef(messages);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const modelTriggerRef = useRef<HTMLButtonElement | null>(null);
  const modelPopoverRef = useRef<HTMLDivElement | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(true);
  const sendingRef = useRef(false);
  const composingRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userScrolledUpRef = useRef(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    currentSessionIdRef.current = currentSessionId;
  }, [currentSessionId]);
  useEffect(() => {
    loadingRef.current = loading;
    sendingRef.current = loading;
  }, [loading]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  const getSenderName = () => {
    const user = getCookie("mc_user");
    return user || "用户";
  };
  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      if (mountedRef.current) setToast("");
    }, 2800);
  };
  const loadModels = async () => {
    if (modelsLoaded || loadingModels) return;
    setLoadingModels(true);
    try {
      const response = await fetch("/api/ai/models");
      if (!response.ok) throw new Error("Failed to load models");
      const data = await response.json();
      const modelList = data.data || [];
      if (Array.isArray(modelList)) {
        // 隐藏未知供应商模型：在加载阶段就过滤，确保列表、默认模型与已存模型回退口径一致
        const knownModels = modelList.filter((model: { id?: string; owned_by?: string }) =>
          isKnownVendor(model),
        );
        const processedModels: Model[] = knownModels.map((model) => {
          const isPaidQuota = !!model.quotaNote;
          const rank = isPaidQuota ? -1 : getModelRank(model.id);
          return {
            id: model.id,
            name: model.id.split("/").pop() || model.id,
            owned_by: model.owned_by || "unknown",
            object: model.object,
            created: model.created,
            recommended: rank >= 0,
            rank,
            size: extractModelSize(model.id),
            paid: model.paid === true,
            quotaNote: model.quotaNote,
            channel: model.channel,
          };
        });
        setModels(processedModels);
        const savedModel = localStorage.getItem(SELECTED_MODEL_KEY);
        if (savedModel && processedModels.some((m) => m.id === savedModel)) {
          setSelectedModel(savedModel);
        } else {
          // 优先用配置的默认模型；没有则用优先级最高的推荐模型；
          // 再没有则退到参数量最大的那个 —— 不要用 processedModels[0]，
          // 那只是上游返回顺序里的第一个，可能是个小模型或无关模型。
          const defaultModel = processedModels.find((m) => m.id === DEFAULT_MODEL_ID);
          const topRecommended = processedModels
            .filter((m) => m.recommended)
            .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))[0];
          const largest = [...processedModels].sort(
            (a, b) => (parseFloat(b.size ?? "") || 0) - (parseFloat(a.size ?? "") || 0),
          )[0];
          const fallback = defaultModel || topRecommended || largest || processedModels[0];
          if (fallback) setSelectedModel(fallback.id);
        }
        setModelsLoaded(true);
      }
    } catch (error) {
      console.error("Failed to load models:", error);
      showToast("❌ 加载模型列表失败");
    } finally {
      setLoadingModels(false);
    }
  };
  useEffect(() => {
    if (!models.length) return;
    let filtered = [...models];
    if (modelSearchQuery.trim()) {
      const query = modelSearchQuery.toLowerCase();
      filtered = filtered.filter(
        (model) =>
          model.id.toLowerCase().includes(query) ||
          model.name.toLowerCase().includes(query) ||
          model.owned_by.toLowerCase().includes(query),
      );
    }
    if (modelSortBy === "recommended") {
      // 推荐模型按家族优先级排（rank 越小越靠前）；同优先级再按参数量、名字。
      const rankOf = (m: Model) => (m.recommended ? (m.rank ?? 0) : Number.MAX_SAFE_INTEGER);
      filtered.sort((a, b) => {
        const diff = rankOf(a) - rankOf(b);
        if (diff !== 0) return diff;
        return (
          (parseFloat(b.size ?? "") || 0) - (parseFloat(a.size ?? "") || 0) ||
          a.name.localeCompare(b.name)
        );
      });
    } else if (modelSortBy === "name") {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else if (modelSortBy === "size") {
      // 用 parseFloat 而非 parseInt，否则 6.7B 会被截成 6 与 3B 混排。
      filtered.sort((a, b) => (parseFloat(b.size ?? "") || 0) - (parseFloat(a.size ?? "") || 0));
    }
    setFilteredModels(filtered);
  }, [models, modelSearchQuery, modelSortBy]);

  const handleModelChange = (modelId: string) => {
    setSelectedModel(modelId);
    localStorage.setItem(SELECTED_MODEL_KEY, modelId);
    const model = models.find((m) => m.id === modelId);
    showToast(`✅ 已切换到 ${model?.name || modelId}`);
    setShowModelPanel(false);
    setModelSearchQuery("");
  };

  const removeEmptyAssistantPlaceholder = () => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== currentSessionIdRef.current) return s;
        const msgs = [...s.messages];
        if (
          msgs.length > 0 &&
          msgs[msgs.length - 1].role === "assistant" &&
          msgs[msgs.length - 1].content === ""
        ) {
          msgs.pop();
        }
        return { ...s, messages: msgs };
      }),
    );
    setMessages((prev) => {
      if (
        prev.length > 0 &&
        prev[prev.length - 1].role === "assistant" &&
        prev[prev.length - 1].content === ""
      ) {
        return prev.slice(0, -1);
      }
      return prev;
    });
  };

  const cancelCurrentRequest = () => {
    if (!loadingRef.current && !sendingRef.current) return;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
    sendingRef.current = false;
    removeEmptyAssistantPlaceholder();
  };

  const updateCurrentMessages = (newMessages: Message[]) => {
    setMessages(newMessages);
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== currentSessionIdRef.current) return s;
        const title =
          s.title === "新对话" && newMessages.length > 0 ? generateTitle(newMessages) : s.title;
        return { ...s, messages: newMessages, title };
      }),
    );
  };

  const sendMessage = async (
    text: string,
    historyOverride?: Message[],
    apiTextOverride?: string,
  ) => {
    if (!text.trim() || sendingRef.current) return;

    sendingRef.current = true;
    setEditId(null);

    // Abort previous request if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    const base = historyOverride ?? messagesRef.current;
    const userMsg: Message = {
      role: "user",
      content: text,
      timestamp: Date.now(),
      senderName: getSenderName(),
    };
    // 询问卡片：UI 显示可读的选项文案，API 上下文仍收到 JSON 回答
    const apiUserMsg: Message = apiTextOverride
      ? { ...userMsg, content: apiTextOverride }
      : userMsg;
    const newHistory = [...base.slice(-MAX_CONTEXT_MESSAGES), userMsg];
    const apiHistory = [...base.slice(-MAX_CONTEXT_MESSAGES), apiUserMsg];
    const withPlaceholder: Message[] = [
      ...newHistory,
      {
        role: "assistant",
        content: "",
        timestamp: Date.now(),
        senderName: "EPBot",
      },
    ];
    updateCurrentMessages(withPlaceholder);
    setInput("");
    setLoading(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;
    // 等待时长：从发起请求到收到第一段内容（含错误事件）
    const startedAt = Date.now();
    let firstResponseAt: number | null = null;
    let reply = "";
    let receivedContent = false;
    // 失败是否属于服务端问题：只有服务端问题才在消息下方展示链路自检。
    // 默认按服务端问题处理，遇到 403/429 这类请求侧响应再改回 false。
    let serverSideFailed = true;
    // 用户可能在等待期间切换模型，失败消息要记住**发起请求时**的模型
    const requestModel = selectedModel || undefined;
    try {
      await fetchEventSource("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Strip old <thinking> blocks from assistant turns to save context.
          messages: apiHistory.map((msg) =>
            msg.role === "assistant" ? { ...msg, content: stripThinking(msg.content) } : msg,
          ),
          model: requestModel,
          deepThinking,
        }),
        signal: controller.signal,
        async onopen(response) {
          if (!response.ok) {
            // 认证失败 / 被限流不是服务器的锅，别弹自检给玩家看
            if (response.status === 403 || response.status === 429) {
              serverSideFailed = false;
            }
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
        },
        onmessage(ev) {
          if (!ev.data || ev.data === "[DONE]") return;
          try {
            const j = JSON.parse(ev.data);

            // 第一段响应（正文或错误）到达时记录等待时长，只写一次。
            // 后续增量更新都基于 {...last} 展开，因此这个字段会被保留下来。
            if (firstResponseAt === null) {
              firstResponseAt = Date.now();
              const waitMs = firstResponseAt - startedAt;
              const stamp = (list: Message[]) => {
                const last = list[list.length - 1];
                if (last?.role === "assistant") list[list.length - 1] = { ...last, waitMs };
              };
              setMessages((prev) => {
                const next = [...prev];
                stamp(next);
                return next;
              });
              setSessions((prev) =>
                prev.map((s) => {
                  if (s.id !== currentSessionIdRef.current) return s;
                  const msgs = [...s.messages];
                  stamp(msgs);
                  return { ...s, messages: msgs };
                }),
              );
            }

            if (j.type === "error") {
              const errorMsg = j.message || j.errorText || "未知错误";
              const fullErrorMsg = `错误：${errorMsg}`;
              reply = fullErrorMsg;
              receivedContent = true;
              // 后端标记了 serverSide 就用它；缺字段时按服务端问题处理
              serverSideFailed = j.serverSide !== false;

              setSessions((prev) =>
                prev.map((s) => {
                  if (s.id !== currentSessionIdRef.current) return s;
                  const msgs = [...s.messages];
                  const last = msgs[msgs.length - 1];
                  if (last?.role === "assistant") {
                    msgs[msgs.length - 1] = {
                      ...last,
                      content: fullErrorMsg,
                      failed: true,
                      serverSideFailed,
                      model: requestModel,
                    };
                  }
                  return { ...s, messages: msgs };
                }),
              );
              setMessages((prev) => {
                const newMsgs = [...prev];
                const last = newMsgs[newMsgs.length - 1];
                if (last?.role === "assistant") {
                  newMsgs[newMsgs.length - 1] = {
                    ...last,
                    content: fullErrorMsg,
                    failed: true,
                    serverSideFailed,
                    model: requestModel,
                  };
                }
                return newMsgs;
              });

              showToast(`❌ ${errorMsg}`);
              return;
            }

            let content = "";
            if (j.type === "text-delta" && j.delta) content = j.delta;
            else if (j.content) content = j.content;
            else if (j.choices?.[0]?.delta?.content) content = j.choices[0].delta.content;

            if (content) {
              reply += content;
              receivedContent = true;
              setSessions((prev) =>
                prev.map((s) => {
                  if (s.id !== currentSessionIdRef.current) return s;
                  const msgs = [...s.messages];
                  const last = msgs[msgs.length - 1];
                  if (last?.role === "assistant") {
                    msgs[msgs.length - 1] = {
                      ...last,
                      content: reply,
                    };
                  }
                  return { ...s, messages: msgs };
                }),
              );
              setMessages((prev) => {
                const newMsgs = [...prev];
                const last = newMsgs[newMsgs.length - 1];
                if (last?.role === "assistant") {
                  newMsgs[newMsgs.length - 1] = {
                    ...last,
                    content: reply,
                  };
                }
                return newMsgs;
              });
            }
          } catch {
            console.warn("SSE parse error:", ev.data);
          }
        },
        onerror(err) {
          if (!controller.signal.aborted) {
            showToast("❌ 连接中断，请重试");
          }
          // Do NOT remove the placeholder here. Let finally() replace the
          // empty placeholder with a clear fallback message so the bubble
          // never silently disappears.
          throw err; // Prevent fetchEventSource from retrying
        },
      });
    } catch {
      // Connection/open errors are already surfaced via onerror.
      // Aborted (user-initiated) requests need no extra handling.
    } finally {
      // 只有「当前仍生效的请求」才能清理全局状态。
      // 被取消的旧请求其 finally 会晚一步执行：若无条件 setLoading(false)，
      // 会把刚发起的新请求（例如编辑后立刻重发）的加载态提前关掉，
      // 导致停止按钮变回发送按钮、还能被重复提交。
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setLoading(false);
        sendingRef.current = false;
      }
      // Replace the empty assistant placeholder with a fallback message.
      // Skip when the request was aborted by the user (delete/edit/switch),
      // because the user's action already replaced the message list.
      if (!controller.signal.aborted && (reply === "" || !receivedContent)) {
        const fallbackMsg: Message = {
          role: "assistant",
          content: "抱歉，模型未返回有效回复，请重试或切换模型。",
          timestamp: Date.now(),
          senderName: "EPBot",
          failed: true,
          serverSideFailed,
          model: requestModel,
          // 一个有效事件都没收到时，等待时长即整段请求耗时（否则这条会没有时长显示）
          waitMs: firstResponseAt ? firstResponseAt - startedAt : Date.now() - startedAt,
        };
        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== currentSessionIdRef.current) return s;
            const msgs = [...s.messages];
            if (
              msgs.length > 0 &&
              msgs[msgs.length - 1].role === "assistant" &&
              msgs[msgs.length - 1].content === ""
            ) {
              msgs[msgs.length - 1] = fallbackMsg;
            }
            return { ...s, messages: msgs };
          }),
        );
        setMessages((prev) => {
          const newMsgs = [...prev];
          if (
            newMsgs.length > 0 &&
            newMsgs[newMsgs.length - 1].role === "assistant" &&
            newMsgs[newMsgs.length - 1].content === ""
          ) {
            newMsgs[newMsgs.length - 1] = fallbackMsg;
          }
          return newMsgs;
        });
      }
    }
  };

  const send = () => {
    if (input.trim() && !sendingRef.current) sendMessage(input.trim());
  };

  // 询问卡片回答：保留历史消息与提问卡片，UI 展示所选选项，API 上下文收到 JSON
  const handleClarification = (payload: string) => {
    if (sendingRef.current) return;
    const msgs = messagesRef.current;
    const last = msgs[msgs.length - 1];
    if (last?.role !== "assistant" || !ASK_TAG_RE.test(last.content)) return;
    let displayText = payload;
    try {
      const parsed = JSON.parse(payload) as { answer?: unknown };
      if (typeof parsed?.answer === "string") displayText = parsed.answer;
    } catch {
      // 非 JSON 直接按原文展示
    }
    void sendMessage(displayText, msgs, payload);
  };

  // Retry the last request: drop the trailing failed assistant message and
  // re-send the last user message. Uses the same historyOverride pattern as
  // saveEdit to avoid reintroducing stale messages.
  const retryLast = () => {
    if (sendingRef.current || loadingRef.current) return;
    const msgs = messagesRef.current;
    let lastUserIndex = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === "user") {
        lastUserIndex = i;
        break;
      }
    }
    if (lastUserIndex === -1) return;
    const userMsg = msgs[lastUserIndex];
    const truncated = msgs.slice(0, lastUserIndex);
    updateCurrentMessages(truncated);
    sendMessage(userMsg.content, truncated);
  };

  const deleteMessage = (index: number) => {
    if (loadingRef.current || sendingRef.current) {
      cancelCurrentRequest();
    }
    updateCurrentMessages(messages.slice(0, index));
    showToast("✅ 已删除后续消息");
  };

  const startEdit = (index: number, content: string) => {
    setEditId(index);
    setEditContent(content);
  };

  const saveEdit = (index: number) => {
    const trimmed = editContent.trim();
    if (!trimmed) {
      showToast("⚠️ 内容不能为空");
      setEditId(null);
      return;
    }
    // AI 还在回复时必须先取消这次请求。
    // 否则下面的 sendMessage() 会被开头的 sendingRef 守卫静默 return，
    // 而消息列表已经在上一步被截断 —— 结果是新消息没发出去、原来的也被删掉，
    // 表现为「编辑并发送后消息丢失」。
    if (loadingRef.current || sendingRef.current) {
      cancelCurrentRequest();
    }
    const truncated = messages.slice(0, index);
    updateCurrentMessages(truncated);
    setEditId(null);
    // Pass the truncated history explicitly: messagesRef.current is only
    // synced after render, so it would otherwise still contain the old
    // (edited + assistant) messages, leaving stale entries behind.
    sendMessage(trimmed, truncated);
  };

  const createNewSession = () => {
    if (loadingRef.current || sendingRef.current) cancelCurrentRequest();
    setEditId(null);
    setEditContent("");
    const newSession: Session = {
      id: crypto.randomUUID(),
      title: "新对话",
      messages: [],
      createdAt: Date.now(),
    };
    setSessions((prev) => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setMessages([]);
    setMobileNavOpen(false);
  };

  const deleteSession = (id: string) => {
    if ((loadingRef.current || sendingRef.current) && id === currentSessionIdRef.current) {
      cancelCurrentRequest();
    }
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      if (filtered.length === 0) {
        const newSession: Session = {
          id: crypto.randomUUID(),
          title: "新对话",
          messages: [],
          createdAt: Date.now(),
        };
        setCurrentSessionId(newSession.id);
        setMessages([]);
        showToast("✅ 会话已删除");
        return [newSession];
      }
      if (id === currentSessionIdRef.current) {
        const nextSession = filtered[0];
        setCurrentSessionId(nextSession.id);
        setMessages(nextSession.messages);
      }
      showToast("✅ 会话已删除");
      return filtered;
    });
  };

  const switchSession = (id: string) => {
    if (loadingRef.current || sendingRef.current) cancelCurrentRequest();
    setCurrentSessionId(id);
    const session = sessions.find((s) => s.id === id);
    if (session) setMessages(session.messages);
    else setMessages([]);
    setMobileNavOpen(false);
  };

  const handleExport = () => {
    if (loadingRef.current || sendingRef.current) {
      showToast("⚠️ 请等待当前回复结束后再导出");
      return;
    }
    const valid = sessions.filter((s) => s.messages.length > 0);
    if (valid.length === 0) {
      showToast("⚠️ 暂无可导出的对话内容");
      return;
    }
    try {
      downloadChatBackup(valid);
      showToast(`✅ 已导出 ${valid.length} 个对话`);
    } catch {
      showToast("❌ 导出失败");
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (loadingRef.current || sendingRef.current) {
      showToast("⚠️ 请等待当前回复结束后再导入");
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      showToast("⚠️ 文件过大，请分批导入");
      return;
    }
    try {
      const imported = parseChatBackup(await file.text());
      if (imported.length === 0) {
        showToast("⚠️ 文件中没有对话数据");
        return;
      }
      const existingIds = new Set(sessions.map((s) => s.id));
      const fresh = imported.filter((s) => !existingIds.has(s.id));
      const skipped = imported.length - fresh.length;
      if (fresh.length === 0) {
        showToast(`✅ 已存在，跳过 ${skipped} 个重复对话`);
        return;
      }
      const merged = [...fresh, ...sessions];
      if (new Blob([JSON.stringify(merged)]).size > MAX_IMPORT_BYTES) {
        showToast("⚠️ 导入后超出浏览器存储上限，请清理旧对话后重试");
        return;
      }
      setSessions(merged);
      const current = sessions.find((s) => s.id === currentSessionId);
      if (!current || (current.messages.length === 0 && fresh[0].messages.length > 0)) {
        setCurrentSessionId(fresh[0].id);
        setMessages(fresh[0].messages);
      }
      showToast(`✅ 已导入 ${fresh.length} 个对话${skipped ? `（跳过 ${skipped} 个重复）` : ""}`);
    } catch (err) {
      showToast(`❌ ${err instanceof Error ? err.message : "导入失败"}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !composingRef.current) {
      e.preventDefault();
      send();
    }
  };

  // 初始化
  useEffect(() => {
    const savedSessions = localStorage.getItem(STORAGE_KEY);
    const savedCurrentId = localStorage.getItem(CURRENT_SESSION_KEY);
    let parsedSessions: Session[] = [];
    if (savedSessions) {
      try {
        parsedSessions = JSON.parse(savedSessions);
      } catch {}
    }
    if (parsedSessions.length === 0) {
      const defaultSession: Session = {
        id: crypto.randomUUID(),
        title: "新对话",
        messages: [],
        createdAt: Date.now(),
      };
      parsedSessions = [defaultSession];
    }
    setSessions(parsedSessions);
    let targetId = savedCurrentId;
    if (!targetId || !parsedSessions.find((s) => s.id === targetId))
      targetId = parsedSessions[0].id;
    setCurrentSessionId(targetId);
    const targetSession = parsedSessions.find((s) => s.id === targetId);
    if (targetSession) setMessages(targetSession.messages);

    const savedModel = localStorage.getItem(SELECTED_MODEL_KEY);
    if (savedModel) setSelectedModel(savedModel);
    const savedDeepThinking = localStorage.getItem(DEEP_THINKING_KEY);
    if (savedDeepThinking !== null) setDeepThinking(savedDeepThinking === "true");

    fetch("/api/ai/consent")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setAiConsent(typeof data?.granted === "boolean" ? data.granted : null))
      .catch(() => setAiConsent(null));
  }, []);

  const handleConsentClick = () => {
    if (aiConsent === null) {
      setShowLoginPrompt(true);
      return;
    }
    void toggleAiConsent();
  };

  const toggleAiConsent = async () => {
    const next = !aiConsent;
    try {
      const res = await fetch("/api/ai/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ granted: next }),
      });
      if (!res.ok) throw new Error();
      setAiConsent(next);
      showToast(next ? "✅ 已允许 AI 读取你的玩家数据" : "✅ 已关闭 AI 玩家数据授权");
    } catch {
      showToast("❌ 授权状态更新失败，请重试");
    }
  };

  // Cleanup on unmount: abort requests and clear timers
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      speech.cancel();
      setSpeakingId(null);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (sessions.length > 0) {
      const usage = getStorageUsagePercent();
      if (usage >= MAX_STORAGE_PERCENT) showToast("⚠️ 存储空间即将用尽，请删除部分对话");
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    }
  }, [sessions]);

  useEffect(() => {
    if (currentSessionId) localStorage.setItem(CURRENT_SESSION_KEY, currentSessionId);
  }, [currentSessionId]);

  // Auto-scroll on new messages, but only if user hasn't scrolled up
  useEffect(() => {
    if (!userScrolledUpRef.current && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleChatScroll = () => {
    const container = chatContainerRef.current;
    if (!container) return;
    const threshold = 60;
    const isAtBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
    userScrolledUpRef.current = !isAtBottom;
  };

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxHeight = 144;
    el.style.height = `${input ? Math.min(el.scrollHeight, maxHeight) : 42}px`;
  }, [input]);

  const toggleModelPanel = () => {
    if (showModelPanel) {
      setShowModelPanel(false);
      return;
    }
    if (!modelsLoaded) loadModels();
    const rect = modelTriggerRef.current?.getBoundingClientRect();
    const width = Math.min(384, window.innerWidth - 24);
    const left = rect
      ? Math.max(12, Math.min(rect.left - 12, window.innerWidth - width - 12))
      : Math.max(12, (window.innerWidth - width) / 2);
    // 触发器上方空间够就向上展开，否则向下展开，避免被视口边缘裁切
    const above = !rect || rect.top > 320;
    const maxHeight = Math.max(
      220,
      Math.min(
        460,
        above ? (rect ? rect.top - 96 : 420) : window.innerHeight - (rect ? rect.bottom : 0) - 24,
      ),
    );
    setModelPopoverPos({
      left,
      maxHeight,
      ...(above
        ? { bottom: rect ? window.innerHeight - rect.top + 8 : 96 }
        : { top: rect ? rect.bottom + 8 : 96 }),
    });
    setShowModelPanel(true);
  };

  useEffect(() => {
    if (!showModelPanel) return;
    const timer = setTimeout(() => searchInputRef.current?.focus(), 50);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowModelPanel(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (modelPopoverRef.current?.contains(target) || modelTriggerRef.current?.contains(target)) {
        return;
      }
      setShowModelPanel(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [showModelPanel]);

  const currentSession = sessions.find((s) => s.id === currentSessionId);
  const currentModel = models.find((m) => m.id === selectedModel);

  // 授权与模型选择放在输入框下沿，两种输入框状态共用同一组控件
  const consentButton = (
    <button
      onClick={handleConsentClick}
      title={
        aiConsent === null
          ? "登录后授权 AI 读取你的玩家数据（背包/账号状态）"
          : aiConsent
            ? "已允许 AI 读取你的玩家数据（背包/账号状态），点击关闭"
            : "允许 AI 读取你的玩家数据（背包/账号状态），点击开启"
      }
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition-colors duration-200",
        aiConsent
          ? "bg-primary/15 text-primary hover:bg-primary/25"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
      )}
    >
      <ShieldCheck className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">
        {aiConsent ? "玩家数据已授权" : aiConsent === null ? "登录并授权" : "授权玩家数据"}
      </span>
    </button>
  );

  const modelTriggerButton = (
    <button
      ref={modelTriggerRef}
      onClick={toggleModelPanel}
      title={
        currentModel?.channel
          ? `切换模型 · 供应商：${MODEL_CHANNELS[currentModel.channel]?.label ?? ""}`
          : "切换模型"
      }
      className="inline-flex min-w-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
    >
      {selectedModel && <ModelIcon modelId={selectedModel} size={14} />}
      <span className="max-w-28 truncate font-medium text-foreground">
        {currentModel?.name || selectedModel || "选择模型"}
      </span>
      <span className="hidden sm:inline-flex">
        <ChannelBadge channel={currentModel?.channel} />
      </span>
      <ChevronDown className="h-3 w-3 shrink-0" />
    </button>
  );

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm transition-all",
        className,
      )}
    >
      {toast && (
        <div className="fixed top-4 left-1/2 z-60 flex -translate-x-1/2 animate-in items-center gap-2 rounded-lg border border-border bg-popover px-4 py-2 text-xs whitespace-nowrap text-popover-foreground shadow-lg duration-200 fade-in slide-in-from-top-2">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
          {toast}
        </div>
      )}
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleImportFile}
      />

      {showLoginPrompt && (
        <div
          className="fixed inset-0 z-70 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setShowLoginPrompt(false)}
        >
          <div
            className="w-full max-w-sm animate-in rounded-2xl border border-border bg-card p-5 shadow-xl duration-200 zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck className="h-4 w-4" />
              </span>
              需要登录才能授权
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              授权 AI 读取你的玩家数据（背包、账号状态等）前，请先登录 EndlessPixel
              账号。授权可随时关闭，仅对你本人账号生效。
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setShowLoginPrompt(false)}
                className="rounded-lg bg-secondary px-3 py-1.5 text-xs text-secondary-foreground hover:bg-secondary/70"
              >
                取消
              </button>
              <a
                href="/login"
                className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
              >
                前往登录
              </a>
            </div>
          </div>
        </div>
      )}

      {showModelPanel &&
        modelPopoverPos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={modelPopoverRef}
            style={{
              left: modelPopoverPos.left,
              top: modelPopoverPos.top,
              bottom: modelPopoverPos.bottom,
              maxHeight: modelPopoverPos.maxHeight,
            }}
            className="fixed z-70 flex w-[min(24rem,calc(100vw-1.5rem))] animate-in flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl duration-150 zoom-in-95 fade-in"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2.5">
              <h4 className="text-sm font-semibold text-foreground">选择模型</h4>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>共 {filteredModels.length} 个</span>
                <button
                  onClick={() => setShowModelPanel(false)}
                  className="rounded-lg p-1 transition-colors hover:bg-secondary"
                  title="关闭模型选择"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2 border-b border-border px-4 py-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="搜索模型名称、ID 或提供商..."
                  value={modelSearchQuery}
                  onChange={(e) => setModelSearchQuery(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>
              <select
                value={modelSortBy}
                onChange={(e) => setModelSortBy(e.target.value as "recommended" | "name" | "size")}
                className="h-9 rounded-lg border border-input bg-background px-2 text-xs text-muted-foreground focus:outline-none"
              >
                <option value="recommended">推荐优先</option>
                <option value="name">按名称</option>
                <option value="size">按参数量</option>
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {loadingModels ? (
                <div className="space-y-3" role="status" aria-label="加载模型中">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="rounded-lg border border-foreground/10 p-3">
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-4 w-4 rounded-md" />
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="ml-auto h-3 w-12" />
                      </div>
                      <Skeleton className="mt-2 h-3 w-2/3" />
                    </div>
                  ))}
                </div>
              ) : filteredModels.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-muted-foreground">未找到匹配的模型</p>
                  {modelSearchQuery && (
                    <button
                      onClick={() => setModelSearchQuery("")}
                      className="mt-2 px-3 py-1 text-xs text-foreground/70 hover:text-foreground"
                    >
                      清除搜索
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {(
                    ["huancheng", "siliconflow", "v36", "free2048", "openrouter"] as ModelChannelId[]
                  ).map(
                    (channel, index) => {
                      const list = filteredModels.filter((m) => m.channel === channel);
                      if (list.length === 0) return null;
                      return (
                        <section key={channel}>
                          <div className="flex items-baseline gap-2 px-2 py-1.5">
                            <span className="font-mono text-[11px] text-primary">0{index + 1}</span>
                            <h5 className="text-xs font-semibold text-foreground">
                              {MODEL_CHANNELS[channel].label}
                            </h5>
                            <span className="text-[11px] text-muted-foreground">{list.length}</span>
                          </div>
                          <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
                            {list.map((model) => (
                              <li key={model.id}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleModelChange(model.id);
                                    setShowModelPanel(false);
                                  }}
                                  className={cn(
                                    "flex w-full items-center gap-3 px-2 py-2.5 text-left transition-colors",
                                    selectedModel === model.id
                                      ? "bg-secondary"
                                      : "hover:bg-secondary/60",
                                  )}
                                >
                                  <ModelIcon modelId={model.id} size={16} />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="truncate text-sm font-medium text-foreground">
                                        {model.name}
                                      </span>
                                      {model.recommended && (
                                        <span className="text-[10px] text-primary">推荐</span>
                                      )}
                                      {model.quotaNote && (
                                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-600 dark:text-amber-400">
                                          ￥1000 共享额度
                                        </span>
                                      )}
                                    </div>
                                    <div className="truncate font-mono text-[11px] text-muted-foreground">
                                      {model.id}
                                    </div>
                                  </div>
                                  {selectedModel === model.id && (
                                    <Check className="h-4 w-4 shrink-0 text-primary" />
                                  )}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </section>
                      );
                    },
                  )}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}

      <div className="relative flex h-full w-full overflow-hidden border border-foreground/15 bg-background shadow-xl md:h-[85vh] md:w-[85vw] md:rounded-xl">
        {/* 移动端侧边栏遮罩 */}
        {mobileNavOpen && (
          <div
            className="absolute inset-0 z-30 bg-black/50 md:hidden"
            onClick={() => setMobileNavOpen(false)}
          />
        )}
        {/* 左侧边栏：桌面内联，移动端浮层抽屉 */}
        <div
          className={cn(
            "flex h-full shrink-0 flex-col bg-card",
            "absolute inset-y-0 left-0 z-40 max-w-[80vw] transition-transform duration-300 md:static md:z-auto md:max-w-none md:translate-x-0 md:transition-none",
            mobileNavOpen ? "translate-x-0" : "-translate-x-full",
            sidebarCollapsed ? "md:w-12" : "w-52 md:w-52",
          )}
        >
          <div
            className={cn(
              "flex shrink-0 items-center p-3",
              sidebarCollapsed ? "justify-center" : "justify-between",
            )}
          >
            {!sidebarCollapsed && <h4 className="text-sm font-medium text-foreground">对话历史</h4>}
            <div className="flex gap-1">
              {!sidebarCollapsed && (
                <>
                  <button
                    onClick={handleExport}
                    className="rounded-lg p-1.5 transition-colors duration-200 hover:bg-secondary"
                    title="导出对话数据"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => importInputRef.current?.click()}
                    className="rounded-lg p-1.5 transition-colors duration-200 hover:bg-secondary"
                    title="导入对话数据"
                  >
                    <Upload className="h-4 w-4" />
                  </button>
                </>
              )}
              <button
                onClick={() => {
                  if (window.innerWidth < 768) {
                    setMobileNavOpen(false);
                  } else {
                    setSidebarCollapsed(!sidebarCollapsed);
                  }
                }}
                className="rounded-lg p-1.5 transition-colors duration-200 hover:bg-secondary"
                title={sidebarCollapsed ? "展开侧边栏" : "收起侧边栏"}
              >
                {sidebarCollapsed ? (
                  <Menu className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {!sidebarCollapsed && (
            <div className="shrink-0 px-3 pb-2">
              <button
                onClick={createNewSession}
                title="开启新对话"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                <Plus className="h-3.5 w-3.5" />
                开启新对话
              </button>
            </div>
          )}

          {!sidebarCollapsed && (
            <div className="shrink-0 px-3 pb-2">
              <div className="relative">
                <Search className="absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={sessionSearchQuery}
                  onChange={(e) => setSessionSearchQuery(e.target.value)}
                  placeholder="搜索对话..."
                  className="h-8 w-full rounded-lg border border-input bg-background pr-2 pl-8 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {groupSessions(
              sessionSearchQuery.trim()
                ? sessions.filter((s) =>
                    s.title.toLowerCase().includes(sessionSearchQuery.trim().toLowerCase()),
                  )
                : sessions,
            ).map((group) => (
              <div key={group.label} className="space-y-1">
                {!sidebarCollapsed && (
                  <div className="px-2 pt-2 pb-1 text-[11px] font-semibold text-muted-foreground">
                    {group.label}
                  </div>
                )}
                {group.items.map((session) => (
                  <div
                    key={session.id}
                    className={cn(
                      "group flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 transition-colors duration-200",
                      session.id === currentSessionId
                        ? "bg-secondary font-medium"
                        : "hover:bg-secondary/60",
                      sidebarCollapsed && "justify-center px-2",
                    )}
                    onClick={() => switchSession(session.id)}
                    title={sidebarCollapsed ? session.title : undefined}
                  >
                    {sidebarCollapsed ? (
                      <div className="flex h-5 w-5 items-center justify-center rounded-md bg-primary/10 text-xs font-medium text-primary">
                        {session.title.charAt(0)}
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs text-foreground">{session.title}</div>
                          <div className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Clock className="h-2.5 w-2.5 shrink-0" />
                            {formatSessionTime(session.createdAt)}
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSession(session.id);
                          }}
                          className="rounded p-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100 hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>

          {!sidebarCollapsed && (
            <div className="shrink-0 border-t border-foreground/10 p-3">
              <div className="flex items-center gap-2 rounded-xl bg-secondary/40 px-2.5 py-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                  {aiConsent ? "玩" : "EP"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-foreground">
                    {aiConsent === null ? "未登录" : "已登录 · EndlessPixel"}
                  </div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {aiConsent ? "玩家数据已授权" : "点输入框下方「登录并授权」"}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 右侧主内容区 */}
        <div className="relative flex h-full min-w-0 flex-1 flex-col bg-background">
          <div className="shrink-0 border-b border-foreground/10 bg-background/80 px-4 py-3 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  onClick={() => setMobileNavOpen(true)}
                  className="-ml-1 shrink-0 rounded-lg p-1.5 transition-colors duration-200 hover:bg-secondary md:hidden"
                  title="打开对话列表"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <h3 className="truncate font-semibold text-foreground">
                  {currentSession?.title || "EPBot 客服助手"}
                </h3>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 transition-colors duration-200 hover:bg-secondary"
                title="关闭聊天"
              >
                <Minimize2 className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            ref={chatContainerRef}
            onScroll={handleChatScroll}
            className="flex-1 space-y-5 overflow-y-auto scroll-smooth p-4 md:p-5"
          >
            <AnimatePresence mode="wait" initial={false}>
              {messages.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.99, transition: viewExit }}
                  transition={viewTransition}
                  className="flex h-full flex-col items-center justify-center px-2 py-6 text-center text-muted-foreground"
                >
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    有什么我能帮你的吗？
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    EndlessPixel 服务器 · EPBot 客服助手
                  </p>

                  {/* 空会话时输入框居中作为唯一焦点，快捷提问紧贴其下 */}
                  <div className="mt-6 w-full max-w-xl rounded-2xl border border-border bg-card p-2.5 text-left shadow-sm transition-all focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20">
                    <textarea
                      ref={textareaRef}
                      className="max-h-36 min-h-10 w-full resize-none overflow-y-auto bg-transparent px-2 py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      onCompositionStart={() => {
                        composingRef.current = true;
                      }}
                      onCompositionEnd={() => {
                        composingRef.current = false;
                      }}
                      placeholder="问我背包里有什么、有哪些成就、整合包怎么选…（Shift+Enter 换行）"
                      disabled={loading}
                      rows={1}
                    />
                    <div className="mt-1 flex items-center justify-between gap-2 px-1">
                      <div className="flex min-w-0 items-center gap-1">
                        {consentButton}
                        <button
                          type="button"
                          onClick={() => {
                            const next = !deepThinking;
                            setDeepThinking(next);
                            localStorage.setItem(DEEP_THINKING_KEY, String(next));
                          }}
                          title="开启后 AI 会先输出可折叠的思考过程"
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition-colors",
                            deepThinking
                              ? "bg-primary/15 text-primary hover:bg-primary/25"
                              : "text-muted-foreground hover:bg-secondary",
                          )}
                        >
                          <Brain className="h-3.5 w-3.5" />
                          深度思考
                        </button>
                        {modelTriggerButton}
                      </div>
                      <button
                        onClick={loading ? cancelCurrentRequest : send}
                        disabled={loading ? false : !input.trim()}
                        aria-label={loading ? "停止生成" : "发送"}
                        className={cn(
                          "flex items-center justify-center rounded-xl p-2.5 transition-all",
                          loading
                            ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            : input.trim()
                              ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
                              : "cursor-not-allowed bg-muted text-muted-foreground",
                        )}
                      >
                        {loading ? <Square className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid w-full max-w-xl grid-cols-1 gap-1 text-left sm:grid-cols-2">
                    {QUICK_PROMPTS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.label}
                          onClick={() => void sendMessage(item.prompt)}
                          className="group flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-foreground/75 transition-colors hover:bg-secondary/60 hover:text-foreground"
                        >
                          <Icon
                            className={cn(
                              "h-3.5 w-3.5 shrink-0",
                              item.highlight
                                ? "text-primary"
                                : "text-muted-foreground group-hover:text-foreground",
                            )}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-5 text-[10px] text-muted-foreground/60">AI 回复仅供参考</p>
                </motion.div>
              ) : (
                <motion.div
                  key="messages"
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8, transition: viewExit }}
                  transition={viewTransition}
                  onAnimationComplete={() => {
                    if (messages.length > 0 && !userScrolledUpRef.current) {
                      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
                    }
                  }}
                  className="space-y-5"
                >
                  {messages.map((m, i) =>
                    m.role === "user" ? (
                      <motion.div
                        key={i}
                        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={viewTransition}
                        className="flex flex-col items-end gap-1"
                      >
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{m.senderName}</span>
                          <span>{formatTime(m.timestamp)}</span>
                          <button
                            onClick={() => startEdit(i, m.content)}
                            className="p-1 transition-colors duration-200 hover:text-foreground/70"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => deleteMessage(i)}
                            className="p-1 transition-colors duration-200 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {editId === i ? (
                          <div className="flex max-w-[80%] items-center gap-2 rounded-xl bg-secondary px-3 py-2">
                            <textarea
                              autoFocus
                              value={editContent}
                              onChange={(e) => setEditContent(e.target.value)}
                              className="min-h-10 w-full flex-1 resize-none bg-transparent text-sm text-foreground outline-none"
                            />
                            <button
                              onClick={() => saveEdit(i)}
                              className="p-1 text-foreground/70 transition-colors duration-200 hover:text-foreground"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setEditId(null)}
                              className="p-1 text-muted-foreground transition-colors duration-200 hover:text-foreground"
                            >
                              <XIcon className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="max-w-[80%] rounded-xl rounded-br-md border border-primary/15 bg-primary/10 px-3.5 py-2.5 text-sm wrap-break-word text-foreground">
                            {m.content}
                          </div>
                        )}
                      </motion.div>
                    ) : (
                      <motion.div
                        key={i}
                        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={viewTransition}
                        className="flex flex-col items-start gap-1"
                      >
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{m.senderName}</span>
                          <span
                            title={
                              typeof m.waitMs === "number"
                                ? `首字等待 ${(m.waitMs / 1000).toFixed(1)} 秒（${m.waitMs} ms）`
                                : undefined
                            }
                          >
                            {formatTime(m.timestamp)}
                          </span>
                          {m.failed && i === messages.length - 1 && (
                            <button
                              onClick={retryLast}
                              className="flex items-center gap-1 p-1 transition-colors duration-200 hover:text-foreground"
                              title="重试"
                            >
                              <RotateCw className="h-3.5 w-3.5" />
                              <span>重试</span>
                            </button>
                          )}
                          <button
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(m.content);
                                setCopiedId(String(i));
                                showToast("✅ 已复制回答");
                                setTimeout(() => {
                                  setCopiedId((cur) => (cur === String(i) ? null : cur));
                                }, 1500);
                              } catch {
                                showToast("❌ 复制失败");
                              }
                            }}
                            className="p-1 transition-colors duration-200 hover:text-foreground/70"
                            title="复制回答"
                          >
                            {copiedId === String(i) ? (
                              <Check className="h-3.5 w-3.5 text-green-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            onClick={() => {
                              if (speakingId === String(i)) {
                                speech.cancel();
                                setSpeakingId(null);
                                return;
                              }
                              const text = markdownToPlainText(
                                parseThinking(m.content).answer || m.content,
                              );
                              if (!speech.isSupported()) {
                                showToast("❌ 当前浏览器不支持朗读");
                                return;
                              }
                              speech.speak(text, {
                                onStart: () => setSpeakingId(String(i)),
                                onEnd: () =>
                                  setSpeakingId((cur) => (cur === String(i) ? null : cur)),
                                onError: () => {
                                  setSpeakingId((cur) => (cur === String(i) ? null : cur));
                                  showToast("❌ 朗读出错");
                                },
                              });
                            }}
                            className={cn(
                              "p-1 transition-colors duration-200",
                              speakingId === String(i)
                                ? "text-primary"
                                : "hover:text-foreground/70",
                            )}
                            title={speakingId === String(i) ? "停止朗读" : "朗读回答"}
                          >
                            {speakingId === String(i) ? (
                              <Square className="h-3.5 w-3.5" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            onClick={() => deleteMessage(i)}
                            className="p-1 transition-colors duration-200 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div
                          className="prose prose-sm max-w-[85%] rounded-xl rounded-bl-md border border-foreground/10 bg-card px-4 py-3 wrap-break-word text-foreground shadow-sm"
                          // 流式输出中（有内容时）：给气泡挂上打字光标（见 globals.css）
                          data-streaming={
                            loading && i === messages.length - 1 && m.content !== ""
                              ? "true"
                              : undefined
                          }
                        >
                          {(() => {
                            const isStreamingLast = loading && i === messages.length - 1;
                            if (m.content === "" && isStreamingLast) {
                              return <TypingIndicator />;
                            }
                            const parsed = parseThinking(m.content);
                            // 询问卡片之后不渲染任何文本；卡片本体随助理消息内联呈现
                            const visibleAnswer = cutAfterAskTag(parsed.answer);
                            return (
                              <>
                                {(parsed.thinking || !parsed.thinkingDone) && (
                                  <ThinkingBlock
                                    thinking={parsed.thinking}
                                    streaming={!parsed.thinkingDone && isStreamingLast}
                                  />
                                )}
                                {visibleAnswer.trim() ? (
                                  // During streaming, <widget> tags are often incomplete
                                  // (only `<widget name="server_` has arrived). A complete
                                  // widget is rendered immediately (WidgetTag is memoized,
                                  // so later tokens won't remount it / re-fire fetches).
                                  // Incomplete trailing widget tags are hidden until done.
                                  isStreamingLast ? (
                                    <WidgetsWithText
                                      text={hideIncompleteWidget(visibleAnswer)}
                                      onClarification={handleClarification}
                                      askDisabled={i !== messages.length - 1}
                                    />
                                  ) : (
                                    <WidgetsWithText
                                      text={visibleAnswer}
                                      onClarification={handleClarification}
                                      askDisabled={i !== messages.length - 1}
                                    />
                                  )
                                ) : isStreamingLast ? (
                                  <TypingIndicator />
                                ) : null}
                              </>
                            );
                          })()}
                        </div>
                        {m.serverSideFailed && <AiHealthBoard model={m.model} />}
                      </motion.div>
                    ),
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={bottomRef} />
          </div>

          <AnimatePresence initial={false}>
            {messages.length > 0 && (
              <motion.div
                key="composer"
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10, transition: viewExit }}
                transition={reduceMotion ? { duration: 0 } : { ...viewTransition, delay: 0.15 }}
                className="shrink-0 border-t border-foreground/10 bg-background/80 px-4 pt-3 pb-2 backdrop-blur-sm"
              >
                <div className="rounded-2xl border border-border bg-card p-2 shadow-sm transition-all focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20">
                  <textarea
                    ref={textareaRef}
                    className="max-h-36 min-h-10 w-full resize-none overflow-y-auto bg-transparent px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onCompositionStart={() => {
                      composingRef.current = true;
                    }}
                    onCompositionEnd={() => {
                      composingRef.current = false;
                    }}
                    placeholder="问我背包里有什么、有哪些成就、整合包怎么选…（Shift+Enter 换行）"
                    disabled={loading}
                    rows={1}
                  />
                  <div className="mt-1 flex items-center justify-between gap-2 px-1">
                    <div className="flex min-w-0 items-center gap-1">
                      {consentButton}
                      <button
                        type="button"
                        onClick={() => {
                          const next = !deepThinking;
                          setDeepThinking(next);
                          localStorage.setItem(DEEP_THINKING_KEY, String(next));
                        }}
                        title="开启后 AI 会先输出可折叠的思考过程"
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition-colors",
                          deepThinking
                            ? "bg-primary/15 text-primary hover:bg-primary/25"
                            : "text-muted-foreground hover:bg-secondary",
                        )}
                      >
                        <Brain className="h-3.5 w-3.5" />
                        深度思考
                      </button>
                      {modelTriggerButton}
                    </div>
                    <button
                      onClick={loading ? cancelCurrentRequest : send}
                      disabled={loading ? false : !input.trim()}
                      aria-label={loading ? "停止生成" : "发送"}
                      className={cn(
                        "flex items-center justify-center rounded-xl p-2.5 transition-all",
                        loading
                          ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          : input.trim()
                            ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
                            : "cursor-not-allowed bg-muted text-muted-foreground",
                      )}
                    >
                      {loading ? <Square className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-center text-[10px] text-muted-foreground/60">
                  AI 回复仅供参考
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default EPBotChat;
