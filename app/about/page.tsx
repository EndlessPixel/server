import { Button } from "@/components/ui/button";
import { RunningDuration } from "@/components/running-duration";
import { GithubIcon } from "@/components/icons";
import { BRAND_NAME } from "@/lib/brand";
import { ArrowRight, ArrowUpRight, Clock, Gift, Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "关于我们 - EndlessPixel Minecraft 服务器",
  description:
    "了解 EndlessPixel 团队和我们的故事。一个玩家自发组织的 Minecraft 社区服务器，不收费、不用正版。",
  keywords: ["EndlessPixel团队", "关于我们", "服务器历史", "联系方式", "Minecraft社区"],
  openGraph: {
    title: "关于我们 | EndlessPixel Minecraft 服务器",
    description: "了解 EndlessPixel 团队和我们的故事。",
    url: "https://www.endlesspixel.cn/about",
    images: [{ url: "/og-about.jpg", width: 1200, height: 630, alt: "EndlessPixel 关于我们" }],
  },
  robots: { index: true, follow: true },
};

const METRICS = [
  { value: "2 周年", label: "持续运营" },
  { value: "1.7.2–26.3", label: "Java 版本兼容" },
  { value: "0 元", label: "永久免费 · 无需正版" },
  { value: "AGPL-3.0", label: "官网源码开源" },
];

const TEAM_MEMBERS = [
  {
    name: "system_mini",
    role: "创始人",
    description: "全面负责服务器运维、网站更新、域名管理及对外宣传推广。",
    departments: ["服务器部", "维护部", "宣传部", "网络部"],
    responsibilities: ["服务器维护", "网站维护", "域名管理", "宣传推广"],
    qq: "2267848501 · 3319182533 · 1343352337",
  },
  {
    name: "MCL",
    role: "副创始人",
    description: "协助管理团队事务，负责日常协调与监督。",
    departments: [],
    responsibilities: ["团队管理", "日常协调"],
    qq: "3785267350",
  },
  {
    name: "LANt",
    role: "网络部",
    description: "负责提供域名服务。",
    departments: [],
    responsibilities: ["域名管理"],
    qq: "2384269718",
  },
];

const CONTACT_METHODS = [
  {
    name: "QQ 群",
    value: "870594910",
    description: "官方 QQ 交流群",
    href: "https://qm.qq.com/cgi-bin/qm/qr?k=870594910",
    external: true,
    icon: (
      <img
        src="https://cdn.simpleicons.org/qq/white"
        width={18}
        height={18}
        alt=""
        className="h-4.5 w-4.5 invert dark:invert-0"
      />
    ),
  },
  {
    name: "邮箱",
    value: "support@endlesspixel.cn",
    description: "官方邮箱，处理重要事务",
    href: "mailto:support@endlesspixel.cn",
    external: false,
    icon: <Mail className="h-4.5 w-4.5" />,
  },
  {
    name: "Discord",
    value: "EndlessPixel Server",
    description: "官方 Discord 服务器",
    href: "https://discord.gg/k63hRWt3fF",
    external: true,
    icon: (
      <img
        src="https://cdn.simpleicons.org/discord/white"
        width={18}
        height={18}
        alt=""
        className="h-4.5 w-4.5 invert dark:invert-0"
      />
    ),
  },
  {
    name: "GitHub",
    value: "EndlessPixel",
    description: "开源项目和技术交流",
    href: "https://github.com/EndlessPixel",
    external: true,
    icon: (
      <img
        src="https://cdn.simpleicons.org/github/white"
        width={18}
        height={18}
        alt=""
        className="h-4.5 w-4.5 invert dark:invert-0"
      />
    ),
  },
];

const SUPPORT_INFO = [
  {
    title: "在线时间",
    value: "周一至周四 16:50–19:00｜周五 11:50–22:30｜周六 07:30–22:30｜周日 07:30–19:00",
  },
  {
    title: "时间说明",
    value: "仅为规定时间，请以实际安排为准；调休日和节假日看具体安排",
  },
];

const GRID_BG =
  "pointer-events-none absolute inset-0 text-foreground opacity-[0.045] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:72px_72px]";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <main>
        {/* -------------- 实景 Hero -------------- */}
        <section className="relative isolate flex min-h-[82vh] flex-col overflow-hidden bg-black text-white">
          <Image
            src="https://www.minecraft.net/content/dam/minecraftnet/games/minecraft/key-art/MC-Downloadables_Image-0_15th-Anniversary_1110x624.jpg"
            alt="Minecraft 15 周年官方角色群像"
            fill
            priority
            unoptimized
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/10" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/60" />

          <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-6 py-12 lg:px-12 lg:py-16">
            <div className="flex items-center justify-between gap-4 text-[11px] font-medium tracking-[0.22em] text-white/75 uppercase">
              <span className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {BRAND_NAME} / About
              </span>
              <span className="font-mono">Est. 2024.09.16</span>
            </div>

            <div className="max-w-4xl pt-20 pb-6">
              <p className="text-[11px] font-medium tracking-[0.22em] text-white/70 uppercase">
                A free Minecraft community
              </p>
              <h1 className="mt-5 text-5xl leading-[1.08] font-semibold tracking-[-0.045em] text-white sm:text-6xl lg:text-7xl">
                不收费，不用正版，
                <br />
                一直把服开下去<span className="text-primary">.</span>
              </h1>
              <p className="mt-7 max-w-2xl text-lg leading-relaxed text-white/80 md:text-xl">
                {BRAND_NAME}{" "}
                是几个爱玩游戏的玩家凑一起搭的服务器。没有门槛，没有广告，有问题就顺手修，想玩就直接进来。
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-3">
                <Button
                  asChild
                  size="lg"
                  className="rounded-full bg-white px-7 text-black shadow-none hover:bg-white/90"
                >
                  <a
                    href="https://qm.qq.com/cgi-bin/qm/qr?k=870594910"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    加入 QQ 群 <ArrowUpRight className="h-4 w-4" />
                  </a>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="ghost"
                  className="rounded-full border border-white/30 px-7 text-white hover:bg-white/10 hover:text-white"
                >
                  <Link href="/gallery">
                    看看服里的风景 <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* -------------- 我们的故事 -------------- */}
        <section className="border-b border-foreground/10 py-24 lg:py-32">
          <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-12 lg:gap-16 lg:px-12">
            <div className="lg:col-span-4">
              <p className="text-[11px] font-medium tracking-[0.22em] text-primary uppercase">
                Our story
              </p>
              <h2 className="mt-5 text-4xl leading-tight font-semibold tracking-[-0.04em] text-foreground sm:text-5xl">
                从几个人，
                <br />
                到一个世界
              </h2>
            </div>
            <div className="space-y-6 text-lg leading-[1.9] text-foreground/85 lg:col-span-8">
              <p>
                2024 年 9 月 16 日，几个常在一起玩 Minecraft
                的玩家把服务器搭了起来。最开始没什么宏大的计划，只是想有个地方能随时上线、和熟人一起盖点东西，不用为正版账号或付费门槛发愁。
              </p>
              <p>
                后来人慢慢多了，事情也多了：修问题、加玩法、做语言包、维护官网和域名。我们把能公开的都公开了——官网源码采用
                AGPL-3.0，更新日志一直写在 PCL2
                启动器里，群里提的意见我们基本都看，改什么、加什么大多按大家说的来。
              </p>
              <p>
                如今服务器支持 Java 版 1.7.2 到 26.3，准备了 300+ 新结构、1000+ 全新成就与 1800+
                特色内容；新手老人都行，想肝建筑还是随便逛逛，来了总能找到事干。但最让我们在意的仍是那几件小事：不收费、不用正版、始终无广，进服就能玩。
              </p>
              <p className="border-l-2 border-primary/60 pl-5 text-base text-muted-foreground">
                两年坚持，初心不改；免费服务，始终无广。因为有您，我们才能走得更远。
              </p>
            </div>
          </div>
        </section>

        {/* -------------- 事实与数字 -------------- */}
        <section className="border-b border-foreground/10 bg-secondary/30" aria-label="服务器概览">
          <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-foreground/10 sm:grid-cols-4 sm:divide-y-0">
            {METRICS.map((metric) => (
              <div key={metric.label} className="px-6 py-10 lg:px-10">
                <div className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums md:text-3xl">
                  {metric.value}
                </div>
                <div className="mt-2 text-sm text-muted-foreground">{metric.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* -------------- 团队 -------------- */}
        <section id="team" className="scroll-mt-24 border-b border-foreground/10 py-24 lg:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">
            <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[11px] font-medium tracking-[0.22em] text-primary uppercase">
                  The people
                </p>
                <h2 className="mt-5 text-4xl leading-tight font-semibold tracking-[-0.04em] text-foreground sm:text-5xl">
                  背后这几个人
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                从运维到域名，事情不多但都认真。有问题，直接在群里喊我们就行。
              </p>
            </div>

            <div className="divide-y divide-foreground/10 border-y border-foreground/10">
              {TEAM_MEMBERS.map((member, index) => (
                <div
                  key={member.name}
                  className="grid gap-3 py-7 sm:grid-cols-[3rem_12rem_1fr] sm:items-baseline sm:gap-6"
                >
                  <span className="font-mono text-xs text-primary">0{index + 1}</span>
                  <div>
                    <h3 className="text-xl font-semibold tracking-tight text-foreground">
                      {member.name}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">{member.role}</p>
                  </div>
                  <div className="text-sm leading-relaxed text-muted-foreground">
                    <p>{member.description}</p>
                    <p className="mt-2 text-xs text-muted-foreground/80">
                      {[...member.departments, ...member.responsibilities].join(" · ")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* -------------- 加入与开源 -------------- */}
        <section
          id="join"
          className="relative scroll-mt-24 overflow-hidden border-b border-foreground/10 bg-accent/20"
        >
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-48 -right-[10%] h-[32rem] w-[32rem] rounded-full bg-primary/12 blur-[110px]" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
            <div className={GRID_BG} />
          </div>
          <div className="relative mx-auto max-w-7xl px-6 py-24 lg:px-12 lg:py-32">
            <p className="text-[11px] font-medium tracking-[0.22em] text-primary uppercase">
              Join us
            </p>
            <div className="mt-6 grid gap-12 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <h2 className="text-5xl leading-[1.05] font-semibold tracking-[-0.05em] text-foreground sm:text-6xl lg:text-7xl">
                  想来玩就来吧<span className="text-primary">.</span>
                </h2>
                <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground">
                  想进服体验、或者只是好奇我们在搞什么，都欢迎加群聊聊。
                </p>
              </div>
              <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
                <Button asChild size="lg" className="rounded-full px-7">
                  <a
                    href="https://qm.qq.com/cgi-bin/qm/qr?k=870594910"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    加入 QQ 群 <ArrowUpRight className="h-4 w-4" />
                  </a>
                </Button>
                <Button asChild size="lg" variant="outline" className="rounded-full px-7">
                  <Link href="/about/repository">
                    开源仓库 <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>

            <Link
              href="/about/repository"
              className="group mt-16 flex flex-col gap-6 border-t border-foreground/10 pt-10 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-5">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-foreground/10 bg-card/70">
                  <GithubIcon className="h-5 w-5 text-foreground/70" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-foreground">仓库信息与开源许可证</h3>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                    本站源码完全开源（AGPL-3.0），可查看 Stars、语言构成、最新版本与贡献者。
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-foreground/80 transition-transform group-hover:translate-x-1">
                查看仓库 <ArrowUpRight className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </section>

        {/* -------------- 联系 -------------- */}
        <section id="contact" className="scroll-mt-24 py-24 lg:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">
            <div className="mb-12">
              <p className="text-[11px] font-medium tracking-[0.22em] text-primary uppercase">
                Contact
              </p>
              <h2 className="mt-5 text-4xl leading-tight font-semibold tracking-[-0.04em] text-foreground sm:text-5xl">
                找到我们
              </h2>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground">
                无论是进服、提建议，还是只是想聊聊想法，都欢迎通过这些方式联系。
              </p>
            </div>

            <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <div className="divide-y divide-foreground/10 border-y border-foreground/10">
                  {CONTACT_METHODS.map((method) => (
                    <a
                      key={method.name}
                      href={method.href}
                      target={method.external ? "_blank" : undefined}
                      rel={method.external ? "noopener noreferrer" : undefined}
                      className="group flex items-center gap-4 py-5 transition-colors hover:bg-secondary/40 sm:px-3"
                    >
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary text-foreground/70">
                        {method.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <h3 className="font-semibold text-foreground">{method.name}</h3>
                          <span className="text-xs text-muted-foreground">
                            {method.description}
                          </span>
                        </div>
                        <p className="mt-1 truncate font-mono text-sm text-muted-foreground">
                          {method.value}
                        </p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
                    </a>
                  ))}
                </div>

                <div className="mt-8 rounded-2xl border border-foreground/10 bg-card p-6">
                  <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                    管理成员 QQ
                  </p>
                  <dl className="mt-4 space-y-2.5 text-sm">
                    {TEAM_MEMBERS.map((member) => (
                      <div
                        key={member.name}
                        className="flex flex-wrap items-baseline gap-x-3 gap-y-1"
                      >
                        <dt className="font-medium text-foreground">{member.name}</dt>
                        <dd className="font-mono text-xs text-muted-foreground">{member.qq}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              <div className="space-y-5 lg:col-span-5">
                <div className="rounded-2xl border border-foreground/10 bg-card p-7">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Clock className="h-4 w-4 text-primary" />
                    支持信息
                  </div>
                  <dl className="mt-6 space-y-5 text-sm">
                    {SUPPORT_INFO.map((info) => (
                      <div key={info.title}>
                        <dt className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                          {info.title}
                        </dt>
                        <dd className="mt-2 leading-relaxed text-foreground">{info.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="rounded-2xl border border-primary/25 bg-accent/25 p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-xl font-semibold tracking-tight text-foreground">
                      我们二岁啦
                    </h3>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-card/70 px-3 py-1 text-xs font-medium text-foreground">
                      <Gift className="h-3.5 w-3.5 text-primary" />
                      周年庆
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                    EndlessPixel 运营至今已满2周年，感谢您一直以来的信任与支持。
                  </p>
                  <p className="mt-5 text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                    EndlessPixel服务器创立至今
                  </p>
                  <RunningDuration format="normal" size="lg" className="mt-2 text-foreground" />
                  <Button asChild className="mt-6 rounded-full px-6">
                    <a
                      href="https://qm.qq.com/cgi-bin/qm/qr?k=870594910"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Gift className="h-4 w-4" />
                      加入我们，共庆周年
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
