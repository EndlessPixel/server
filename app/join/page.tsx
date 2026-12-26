import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  ExternalLink,
  Megaphone,
  Server,
} from "lucide-react";
import { SimpleIcon, type FallbackName } from "@/components/simple-icon";
import { RecruitmentRepos } from "@/components/recruitment-repos";
import {
  RECRUITMENT_GENERAL_REQUIREMENTS,
  RECRUITMENT_MEDIA_TOOLS,
  RECRUITMENT_NOTICE,
  RECRUITMENT_ROLES,
  RECRUITMENT_TECH,
  type RecruitmentRole,
  type TechKey,
} from "@/lib/recruitment";

export const metadata: Metadata = {
  title: "加入我们 - EndlessPixel Minecraft 服务器",
  description:
    "EndlessPixel 公益志愿岗位招募：开源项目协作者、服务器维护者、AI 知识维护者与宣传部成员。无薪资报酬，不收取任何费用。",
  keywords: ["EndlessPixel", "加入我们", "招募", "志愿服务", "开源协作", "社区管理"],
  openGraph: {
    title: "加入我们 | EndlessPixel Minecraft 服务器",
    description: "公益志愿岗位招募，和我们一起维护项目与社区。",
    url: "https://www.endlesspixel.cn/join",
    images: [{ url: "/banner.jpg", width: 1200, height: 630, alt: "EndlessPixel 加入我们" }],
  },
  robots: { index: true, follow: true },
};

const ROLE_ICONS = {
  code: Code2,
  server: Server,
  ai: BrainCircuit,
  media: Megaphone,
} as const;

const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";
const SECTION_TITLE = "mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl";

const NOTICES = [
  { title: "岗位性质", text: RECRUITMENT_NOTICE.volunteer },
  { title: "费用说明", text: RECRUITMENT_NOTICE.fees },
  { title: "归属与认证", text: RECRUITMENT_NOTICE.ownership },
];

const HIGHLIGHT_TERMS = [
  "无任何薪资报酬",
  "均由个人自行承担",
  "不向成员收取任何费用",
  "无罚款制度",
  "EndlessPixel-Studio",
  "EndlessPixel",
  "没有竞争",
  "没有排名",
  "协作约定",
  "不是考核条款",
  "提前说一声",
  "不要求补齐",
  "不引战",
  "不攻击",
  "不传播违规内容",
  "人工看一遍",
  "确认后再入库",
  "别带版权风险",
] as const;

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const HIGHLIGHT_RE = new RegExp(
  `(${[...HIGHLIGHT_TERMS]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join("|")})`,
  "g",
);

function renderHighlighted(text: string) {
  return text.split(HIGHLIGHT_RE).map((part, index) =>
    HIGHLIGHT_TERMS.includes(part as (typeof HIGHLIGHT_TERMS)[number]) ? (
      <strong key={index} className="font-semibold text-foreground">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

function TechChip({ techKey }: { techKey: TechKey }) {
  const tech = RECRUITMENT_TECH[techKey];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/60 px-2 py-1 text-xs text-foreground/80">
      <SimpleIcon
        slug={tech.slug}
        color={tech.color}
        fallback={(tech.fallback ?? "code") as FallbackName}
      />
      {tech.label}
    </span>
  );
}

function RoleDetails({ role, index }: { role: RecruitmentRole; index: number }) {
  const Icon = ROLE_ICONS[role.icon];
  const number = String(index + 1).padStart(2, "0");
  return (
    <details className="group" open={index === 0}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 py-5 [&::-webkit-details-marker]:hidden">
        <span className="font-mono text-xs text-primary">{number}</span>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary">
          <Icon className="h-4.5 w-4.5 text-foreground/70" />
        </span>
        <span className="text-base font-semibold text-foreground">{role.title}</span>
        <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground group-open:hidden">
          展开要求 <ChevronDown className="h-4 w-4" />
        </span>
        <span className="ml-auto hidden items-center gap-1 text-xs text-muted-foreground group-open:inline-flex">
          收起 <ChevronUp className="h-4 w-4" />
        </span>
      </summary>

      <div className="pb-6 sm:pl-[4.25rem]">
        {role.tech && role.tech.length > 0 && (
          <div className="mb-5 flex flex-wrap gap-1.5">
            {role.tech.map((techKey) => (
              <TechChip key={techKey} techKey={techKey} />
            ))}
          </div>
        )}
        {role.id === "media" && (
          <div className="mb-5 flex flex-wrap gap-1.5">
            {RECRUITMENT_MEDIA_TOOLS.map((tool) => (
              <span
                key={tool.label}
                className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/60 px-2 py-1 text-xs text-foreground/80"
              >
                <SimpleIcon
                  slug={tool.slug}
                  color={tool.color}
                  fallback={(tool.fallback ?? "film") as FallbackName}
                />
                {tool.label}
              </span>
            ))}
          </div>
        )}
        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {role.sections.map((section) => (
            <div key={section.title}>
              <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
              <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-muted-foreground">
                {section.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/40" />
                    <span>{renderHighlighted(item)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </details>
  );
}

const CONTACT_APPS = [
  {
    label: "QQ 群",
    value: "870594910",
    slug: "qq",
    color: "25D0F3",
    fallback: "message",
    href: "https://qm.qq.com/q/sFrax2Ilxe",
  },
  {
    label: "邮箱",
    value: "support@endlesspixel.cn",
    slug: "gmail",
    color: "EA4335",
    fallback: "mail",
    href: "mailto:support@endlesspixel.cn?subject=%E5%8A%A0%E5%85%A5%E6%88%91%E4%BB%AC",
  },
  {
    label: "Discord",
    value: "官方服务器",
    slug: "discord",
    color: "5865F2",
    fallback: "message",
    href: "https://discord.gg/k63hRWt3fF",
  },
  {
    label: "GitHub",
    value: "EndlessPixel-Studio",
    slug: "github",
    color: "181717",
    fallback: "github",
    href: "https://github.com/EndlessPixel-Studio",
  },
] as const;

export default function JoinPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="py-12 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <header className="mb-12 border-b border-foreground/10 pb-6">
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              加入我们
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {renderHighlighted(
                "这里列出的都是公益志愿岗位。没有竞争、没有排名，下面的要求更多是协作约定，不是考核条款；有变化提前说一声就好。",
              )}
            </p>
          </header>

          {/* -------------- 01 先说清楚 -------------- */}
          <section className="mb-16">
            <p className={SECTION_LABEL}>01 / Before you start</p>
            <h2 className={SECTION_TITLE}>先说清楚</h2>
            <dl className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
              {NOTICES.map((notice) => (
                <div
                  key={notice.title}
                  className="grid gap-2 py-4 sm:grid-cols-[9rem_1fr] sm:gap-6"
                >
                  <dt className="text-sm font-semibold text-foreground">{notice.title}</dt>
                  <dd className="text-sm leading-relaxed text-muted-foreground">
                    {renderHighlighted(notice.text)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* -------------- 02 通用协作约定 -------------- */}
          <section className="mb-16">
            <p className={SECTION_LABEL}>02 / How we work</p>
            <h2 className={SECTION_TITLE}>通用协作约定</h2>
            <ol className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
              {RECRUITMENT_GENERAL_REQUIREMENTS.map((requirement, index) => (
                <li
                  key={requirement}
                  className="flex gap-4 py-4 text-sm leading-relaxed text-muted-foreground"
                >
                  <span className="font-mono text-xs text-primary">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{renderHighlighted(requirement)}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* -------------- 03 开放岗位 -------------- */}
          <section className="mb-16">
            <p className={SECTION_LABEL}>03 / Open roles</p>
            <h2 className={SECTION_TITLE}>开放岗位</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              以下岗位均来自管理组提供的招募说明，点击展开查看要求。
            </p>
            <div className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
              {RECRUITMENT_ROLES.map((role, index) => (
                <RoleDetails key={role.id} role={role} index={index} />
              ))}
            </div>
          </section>

          {/* -------------- 04 相关项目仓库 -------------- */}
          <section className="mb-16">
            <p className={SECTION_LABEL}>04 / Projects</p>
            <h2 className={SECTION_TITLE}>相关项目仓库</h2>
            <RecruitmentRepos />
          </section>

          {/* -------------- 05 怎么申请 -------------- */}
          <section id="apply" className="mb-12">
            <p className={SECTION_LABEL}>05 / Apply</p>
            <h2 className={SECTION_TITLE}>怎么申请</h2>
            <p className="mt-2 text-sm text-muted-foreground">可通过以下官方渠道咨询与申请。</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {CONTACT_APPS.map((app) => (
                <a
                  key={app.slug}
                  href={app.href}
                  target={app.href.startsWith("http") ? "_blank" : undefined}
                  rel={app.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="group flex items-center gap-3 rounded-xl border border-foreground/10 bg-card px-3.5 py-3 transition-colors hover:border-primary/30"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary">
                    <SimpleIcon
                      slug={app.slug}
                      color={app.color}
                      fallback={app.fallback as FallbackName}
                      size={18}
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">{app.label}</span>
                    <span className="block truncate font-mono text-[11px] text-muted-foreground">
                      {app.value}
                    </span>
                  </span>
                  <ExternalLink className="ml-auto h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" />
                </a>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <a
                href="https://github.com/EndlessPixel"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-foreground"
              >
                GitHub 账号 EndlessPixel <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://github.com/EndlessPixel-Studio"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-foreground"
              >
                GitHub 组织 EndlessPixel-Studio <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </section>

          <div className="flex items-start gap-3 border-t border-foreground/10 pt-5 text-xs leading-relaxed text-muted-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              本页内容依据管理组提供的招募说明整理，没有虚构岗位、待遇或联系方式。岗位与要求如有调整，以官方公告为准。
              <Link href="/about" className="ml-1 text-foreground/80 hover:underline">
                了解我们
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
