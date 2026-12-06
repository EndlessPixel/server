import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  Code2,
  ExternalLink,
  HeartHandshake,
  Megaphone,
  MessageCircle,
  Server,
  Wallet,
} from "lucide-react";
import { GithubIcon } from "@/components/icons";
import { SimpleIcon, type FallbackName } from "@/components/simple-icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RecruitmentRepos } from "@/components/recruitment-repos";
import {
  RECRUITMENT_GENERAL_REQUIREMENTS,
  RECRUITMENT_MEDIA_TOOLS,
  RECRUITMENT_NOTICE,
  RECRUITMENT_ROLES,
  RECRUITMENT_TECH,
  type TechKey,
  type RecruitmentRole,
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

function TechChip({ techKey }: { techKey: TechKey }) {
  const tech = RECRUITMENT_TECH[techKey];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-foreground/10 bg-secondary/40 px-2 py-1 text-xs text-foreground/80">
      <SimpleIcon
        slug={tech.slug}
        color={tech.color}
        fallback={(tech.fallback ?? "code") as FallbackName}
      />
      {tech.label}
    </span>
  );
}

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

function RoleCard({ role, index }: { role: RecruitmentRole; index: number }) {
  const Icon = ROLE_ICONS[role.icon];
  return (
    <Card
      style={{ animationDelay: `${index * 70}ms` }}
      className="animate-in border border-foreground/10 transition-all duration-500 fade-in-0 fill-mode-both slide-in-from-bottom-3 hover:-translate-y-0.5 hover:shadow-md"
    >
      <CardHeader className="gap-4">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary">
            <Icon className="h-5 w-5 text-foreground/70" />
          </span>
          <div className="space-y-2">
            <CardTitle className="text-xl">{role.title}</CardTitle>
            <Badge variant="secondary" className="w-fit">
              公益志愿
            </Badge>
          </div>
        </div>
      </CardHeader>
      {role.tech && role.tech.length > 0 && (
        <div className="px-6 pb-4">
          <p className="mb-2 text-xs text-muted-foreground">相关技术</p>
          <div className="flex flex-wrap gap-2">
            {role.tech.map((techKey) => (
              <TechChip key={techKey} techKey={techKey} />
            ))}
          </div>
        </div>
      )}
      {role.id === "media" && (
        <div className="px-6 pb-4">
          <p className="mb-2 text-xs text-muted-foreground">常用工具</p>
          <div className="flex flex-wrap gap-2">
            {RECRUITMENT_MEDIA_TOOLS.map((tool) => (
              <span
                key={tool.label}
                className="inline-flex items-center gap-1.5 rounded-lg border border-foreground/10 bg-secondary/40 px-2 py-1 text-xs text-foreground/80"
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
        </div>
      )}
      <CardContent className="space-y-5">
        {role.sections.map((section) => (
          <section key={section.title} className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
            <ul className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
              {section.items.map((item) => (
                <li key={item} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/40" />
                  <span>{renderHighlighted(item)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </CardContent>
    </Card>
  );
}

export default function JoinPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="py-8">
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6 lg:px-8">
          <section className="group text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 animate-in items-center justify-center rounded-2xl bg-secondary duration-500 fade-in-0 zoom-in-95">
              <HeartHandshake className="h-7 w-7 text-foreground/70 transition-transform duration-300 group-hover:rotate-6" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-5xl">
              加入我们
            </h1>
            <p className="mx-auto mt-4 max-w-3xl text-lg leading-relaxed text-muted-foreground">
              {renderHighlighted(
                "这里列出的都是公益志愿岗位。没有竞争、没有排名，下面的要求更多是协作约定，不是考核条款；有变化提前说一声就好。",
              )}
            </p>
          </section>

          <section className="grid gap-4 md:grid-cols-3">
            {[
              { title: "岗位性质", icon: HeartHandshake, text: RECRUITMENT_NOTICE.volunteer },
              { title: "费用说明", icon: Wallet, text: RECRUITMENT_NOTICE.fees },
              { title: "归属与认证", icon: GithubIcon, text: RECRUITMENT_NOTICE.ownership },
            ].map((notice, index) => {
              const Icon = notice.icon;
              return (
                <Card
                  key={notice.title}
                  style={{ animationDelay: `${index * 80}ms` }}
                  className="animate-in border border-foreground/10 transition-all duration-500 fade-in-0 fill-mode-both slide-in-from-bottom-3 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <CardHeader className="gap-2">
                    <Icon className="h-5 w-5 text-foreground/60" />
                    <CardTitle className="text-base">{notice.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm leading-relaxed text-muted-foreground">
                    {renderHighlighted(notice.text)}
                  </CardContent>
                </Card>
              );
            })}
          </section>

          <Card className="border border-foreground/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <CheckCircle2 className="h-5 w-5 text-foreground/60" />
                通用协作约定
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                {RECRUITMENT_GENERAL_REQUIREMENTS.map((requirement, index) => (
                  <li key={requirement} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-foreground/70">
                      {index + 1}
                    </span>
                    <span>{renderHighlighted(requirement)}</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          <section className="space-y-5">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-foreground md:text-3xl">岗位说明</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                以下岗位均来自管理组提供的招募说明。
              </p>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              {RECRUITMENT_ROLES.map((role, index) => (
                <RoleCard key={role.id} role={role} index={index} />
              ))}
            </div>
          </section>

          <RecruitmentRepos />

          <Card className="border border-foreground/10">
            <CardHeader className="gap-2">
              <CardTitle className="flex items-center gap-2 text-xl">
                <MessageCircle className="h-5 w-5 text-foreground/60" />
                怎么申请
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
              <p>可通过以下官方渠道咨询与申请。</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {CONTACT_APPS.map((app) => (
                  <a
                    key={app.slug}
                    href={app.href}
                    target={app.href.startsWith("http") ? "_blank" : undefined}
                    rel={app.href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="group flex items-center gap-3 rounded-xl border border-foreground/10 bg-secondary/30 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-background">
                      <SimpleIcon
                        slug={app.slug}
                        color={app.color}
                        fallback={app.fallback as FallbackName}
                        size={20}
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-foreground">{app.label}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {app.value}
                      </span>
                    </span>
                  </a>
                ))}
              </div>
              <div className="flex flex-wrap gap-4 pt-1">
                <a
                  href="https://github.com/EndlessPixel"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-foreground/70 hover:text-foreground"
                >
                  GitHub 账号 EndlessPixel <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href="https://github.com/EndlessPixel-Studio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-foreground/70 hover:text-foreground"
                >
                  GitHub 组织 EndlessPixel-Studio <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </CardContent>
          </Card>

          <div className="flex items-start gap-3 rounded-xl border border-foreground/10 bg-secondary/30 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              本页内容依据管理组提供的招募说明整理，没有虚构岗位、待遇或联系方式。岗位与要求如有调整，以官方公告为准。
              <Link
                href="/about"
                className="ml-1 text-foreground/70 underline-offset-4 hover:underline"
              >
                了解我们
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
