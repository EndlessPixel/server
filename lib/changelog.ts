import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

/** PCL2 首页仓库里的更新日志源，官网直接读取并解析，避免再依赖 PCL2 客户端查看。 */
export const CHANGELOG_SOURCE =
  "https://raw.githubusercontent.com/EndlessPixel/EndlessPixel-PCL2-Homepage/main/Server_Update/Custom.xaml";

export type ChangelogEntry = {
  /** YYYY/MM/DD */
  date: string;
  lines: string[];
};

function decodeXml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

const DATE_RE = /^\d{4}\/\d{1,2}\/\d{1,2}$/;

function normalizeDate(value: string): string {
  const [year, month, day] = value.split("/");
  return `${year}/${month.padStart(2, "0")}/${day.padStart(2, "0")}`;
}

/**
 * Custom.xaml 是多个根元素的 fragment，且 local:MyCard 会嵌套月份卡片和日期卡片。
 * 用栈跟踪 Title，TextBlock 的 Text 归到栈顶日期卡片即可，不需要完整 XML 解析器。
 */
export function parseChangelogXml(xml: string): ChangelogEntry[] {
  const entries = new Map<string, string[]>();
  const stack: string[] = [];
  const tokenRe = /<local:MyCard\b[^>]*>|<\/local:MyCard>|<TextBlock\b[^>]*\/>/g;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(xml))) {
    const token = match[0];
    if (token.startsWith("<local:MyCard")) {
      const title = token.match(/\bTitle="([^"]*)"/)?.[1] ?? "";
      stack.push(decodeXml(title));
      continue;
    }
    if (token.startsWith("</local:MyCard>")) {
      stack.pop();
      continue;
    }
    const text = token.match(/\bText="([^"]*)"/)?.[1];
    const title = stack[stack.length - 1];
    if (!text || !title || !DATE_RE.test(title)) continue;
    const line = decodeXml(text);
    if (!line) continue;
    const date = normalizeDate(title);
    const lines = entries.get(date) ?? [];
    if (!lines.includes(line)) lines.push(line);
    entries.set(date, lines);
  }

  return Array.from(entries, ([date, lines]) => ({ date, lines })).sort((a, b) =>
    b.date.localeCompare(a.date),
  );
}

const FALLBACK_PATH = path.join(process.cwd(), "data", "changelog.xaml");

/**
 * 优先读远端 XAML；网络不可达时退回仓库内的同步快照。
 * 快照来自 PCL2HOME 仓库，更新日志变动后需要一并刷新。
 */
export async function fetchChangelog(): Promise<ChangelogEntry[]> {
  let xml: string | null = null;
  try {
    const res = await fetch(CHANGELOG_SOURCE, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) xml = await res.text();
  } catch {
    // 网络不可达时使用本地快照
  }
  if (!xml) {
    xml = await readFile(FALLBACK_PATH, "utf8").catch(() => null);
  }
  if (!xml) throw new Error("changelog unavailable");
  return parseChangelogXml(xml);
}
