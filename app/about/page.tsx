import { Button } from "@/components/ui/button";
import { RunningDuration } from "@/components/running-duration";
import { AboutMcStatus } from "@/components/about-mc-status";
import { ServiceNodeMap } from "@/components/service-node-map";
import ServerIpBox from "@/components/server-ip-box";
import { GithubIcon } from "@/components/icons";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Camera,
  Clock,
  FileText,
  Mail,
  MapPin,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "关于我们",
  description:
    "了解 EndlessPixel 团队和我们的故事。一个玩家自发组织的 Minecraft 社区服务器，不收费、不用正版。",
  keywords: ["EndlessPixel团队", "关于我们", "服务器历史", "联系方式", "Minecraft社区"],
  alternates: { canonical: "https://www.endlesspixel.cn/about" },
  openGraph: {
    title: "关于我们 | EndlessPixel Minecraft 服务器",
    description: "了解 EndlessPixel 团队和我们的故事。",
    url: "https://www.endlesspixel.cn/about",
    images: [{ url: "/banner.jpg", width: 1200, height: 630, alt: "EndlessPixel 关于我们" }],
  },
  robots: { index: true, follow: true },
};

const QQ_GROUP_URL = "https://qm.qq.com/cgi-bin/qm/qr?k=870594910";

const TRUST = [
  {
    icon: GithubIcon,
    title: "官网源码开源",
    detail: "AGPL-3.0 · 55 个公开仓库",
    href: "/about/repository",
  },
  {
    icon: FileText,
    title: "PCL2 首页收录",
    detail: "服务器更新日志持续同步",
    href: "/changelog",
  },
  {
    icon: Camera,
    title: "玩家截图册",
    detail: "33 张 4K 投稿 · CC BY-NC-SA 4.0",
    href: "/gallery",
  },
  {
    icon: BadgeCheck,
    title: "官方归属可查",
    detail: "EndlessPixel / EndlessPixel-Studio",
    href: "https://github.com/EndlessPixel",
    external: true,
  },
];

const TEAM: {
  name: string;
  role: string;
  duty: string;
  qq?: string;
  avatar: string;
  links: { label: string; href: string }[];
}[] = [
  {
    name: "system_mini",
    role: "创始人",
    duty: "服务器运维、网站更新、域名管理与对外宣传",
    qq: "2267848501 · 3319182533 · 1343352337",
    avatar: "https://q.qlogo.cn/g?b=qq&nk=1343352337&s=640",
    links: [
      { label: "GitHub", href: "https://github.com/EndlessPixel" },
      { label: "QQ", href: "https://qm.qq.com/q/neDwQpKicM" },
    ],
  },
  {
    name: "MCL",
    role: "副创始人",
    duty: "协助管理团队事务，负责日常协调与监督",
    qq: "3785267350",
    avatar: "https://q.qlogo.cn/g?b=qq&nk=3785267350&s=640",
    links: [{ label: "QQ", href: "https://qm.qq.com/q/PH24WXzoEo" }],
  },
  {
    name: "LANt",
    role: "网络部",
    duty: "负责提供域名服务",
    qq: "2384269718",
    avatar: "https://q.qlogo.cn/g?b=qq&nk=2384269718&s=640",
    links: [
      { label: "GitHub", href: "https://github.com/239LAN" },
      { label: "B站", href: "https://space.bilibili.com/3493282111818118" },
    ],
  },
  {
    name: "Superbomb",
    role: "服务器提供",
    duty: "负责提供服务器",
    qq: "3461896269",
    avatar: "https://q.qlogo.cn/g?b=qq&nk=3461896269&s=640",
    links: [{ label: "GitHub", href: "https://github.com/superbomb404" }],
  },
];

const PROVIDERS = [
  { name: "ChmlFrp", services: ["网站"] },
  { name: "Vercel", services: ["网站"] },
  { name: "GitHub", services: ["网站", "资源分发", "开源托管"] },
  { name: "Modrinth", services: ["资源分发"] },
  { name: "DigitalPlat", services: ["域名"] },
  { name: "DNSHE", services: ["域名"] },
  { name: "Rainyun", services: ["域名"] },
  { name: "Tencent Cloud", services: ["域名"] },
  { name: "Cloudflare", services: ["网站", "域名"] },
  { name: "Gitee", services: ["开源托管"] },
  { name: "CodeBerg", services: ["开源托管"] },
  { name: "QQ", services: ["玩家社区"] },
  { name: "Discord", services: ["玩家社区"] },
  { name: "各大MC服务器站", services: ["宣传"] },
];

const CONTACT_METHODS = [
  { name: "QQ 群", value: "870594910", href: QQ_GROUP_URL, external: true, icon: MapPin },
  {
    name: "邮箱",
    value: "support@endlesspixel.cn",
    href: "mailto:support@endlesspixel.cn",
    external: false,
    icon: Mail,
  },
  {
    name: "Discord",
    value: "EndlessPixel Server",
    href: "https://discord.gg/k63hRWt3fF",
    external: true,
    icon: ArrowUpRight,
  },
  {
    name: "GitHub",
    value: "EndlessPixel",
    href: "https://github.com/EndlessPixel",
    external: true,
    icon: GithubIcon,
  },
];

const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";
const SECTION_TITLE = "mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl";

type ServiceNode = {
  id: number;
  name: string;
  summary: string;
  location: string;
  network: string;
  ip: string;
  coords: string;
  lat: number;
  lon: number;
  labelOffset: [number, number];
};

/** 按服务重要性排列，与地图上的 1–5 编号一一对应。 */
const SERVICE_NODES: ServiceNode[] = [
  {
    id: 1,
    name: "MC 服务器",
    summary: "你连进来玩的那台服务器，1.7.2–26.3 全版本直连，离线模式不用正版。",
    location: "山东淄博",
    network: "AS139180 山东联通",
    ip: "124.132 / 119.188",
    coords: "36.814, 118.055",
    lat: 36.814,
    lon: 118.055,
    labelOffset: [0, -18],
  },
  {
    id: 2,
    name: "官网",
    summary: "浏览本站、查看更新日志与下载客户端。",
    location: "美国 · 加利福尼亚沃尔纳特",
    network: "AS16509 Amazon.com, Inc.",
    ip: "64.29.17.65",
    coords: "34.0119, -117.86",
    lat: 34.0119,
    lon: -117.86,
    labelOffset: [16, -18],
  },
  {
    id: 3,
    name: "系统监控 / 登录 / 数据",
    summary: "承载账号登录、运行状态监控与站点数据。",
    location: "英国 · 英格兰伦敦",
    network: "AS48266 Catixs Ltd",
    ip: "194.147.16.88",
    coords: "51.5164, -0.093",
    lat: 51.5164,
    lon: -0.093,
    labelOffset: [0, -18],
  },
  {
    id: 4,
    name: "备份服务",
    summary: "保存世界存档与定期备份。",
    location: "中国香港 · 九龙",
    network: "AS152918 Liberally Network LLC",
    ip: "23.147.68.176",
    coords: "22.3193, 114.169",
    lat: 22.3193,
    lon: 114.169,
    labelOffset: [0, 18],
  },
  {
    id: 5,
    name: "其余部分服务",
    summary: "其他配套服务。",
    location: "美国 · 加利福尼亚旧金山",
    network: "AS54113 Fastly, Inc.",
    ip: "185.199.109.153",
    coords: "37.7823, -122.391",
    lat: 37.7823,
    lon: -122.391,
    labelOffset: [-16, 18],
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="py-12 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <header className="mb-12 border-b border-foreground/10 pb-6">
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              关于我们
            </h1>
          </header>

          {/* -------------- 01 背后这几个人 -------------- */}
          <section id="team" className="scroll-mt-24">
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className={SECTION_LABEL}>01 / The people</p>
                <h2 className={SECTION_TITLE}>背后这几个人</h2>
              </div>
              <Link
                href="/join"
                className="inline-flex items-center gap-1 text-sm font-medium text-foreground/80 hover:text-foreground"
              >
                想一起维护？查看招募岗位 <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
              {TEAM.map((member) => (
                <li
                  key={member.name}
                  className="flex flex-wrap items-center gap-4 py-4 sm:flex-nowrap"
                >
                  <Image
                    src={member.avatar}
                    alt={`${member.name} 的 QQ 头像`}
                    width={56}
                    height={56}
                    unoptimized
                    className="h-14 w-14 shrink-0 rounded-2xl border border-foreground/10 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-foreground">{member.name}</h3>
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
                        {member.role}
                      </span>
                    </div>
                    {member.duty && (
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {member.duty}
                      </p>
                    )}
                    {member.qq && (
                      <p className="mt-1 font-mono text-[11px] text-muted-foreground/80">
                        QQ {member.qq}
                      </p>
                    )}
                  </div>
                  {member.links.length > 0 && (
                    <div className="flex shrink-0 flex-wrap gap-x-3 gap-y-1">
                      {member.links.map((link) => (
                        <a
                          key={link.label}
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-foreground/75 hover:text-foreground"
                        >
                          {link.label} <ArrowUpRight className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {/* -------------- 02 服务与运行状态 -------------- */}
          <section className="mt-16 md:mt-20">
            <div className="mb-8">
              <p className={SECTION_LABEL}>02 / How we keep it running</p>
              <h2 className={SECTION_TITLE}>我们怎么把服开下去</h2>
            </div>
            <div className="grid gap-4 lg:grid-cols-12">
              {/* 主服：唯一需要玩家主动连接的服务，单独突出 */}
              <div
                id="node-1"
                className="scroll-mt-24 rounded-3xl border border-primary/25 bg-card p-6 shadow-sm transition-colors target:border-primary lg:col-span-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {SERVICE_NODES[0].id}
                    </span>
                    <h3 className="text-lg font-semibold text-foreground">
                      {SERVICE_NODES[0].name}
                    </h3>
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                      核心服务
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">{SERVICE_NODES[0].location}</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {SERVICE_NODES[0].summary}
                </p>

                <div className="mt-5 rounded-2xl bg-secondary/60 p-4">
                  <AboutMcStatus />
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <code className="rounded-xl bg-secondary px-3 py-2 font-mono text-sm text-foreground">
                    mc.endlesspixel.cn
                  </code>
                  <Button asChild size="sm" className="rounded-lg">
                    <Link href="/downloads">
                      怎么进服 <ArrowRight />
                    </Link>
                  </Button>
                </div>

                <details className="mt-5 border-t border-foreground/10 pt-4">
                  <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
                    技术信息
                  </summary>
                  <div className="mt-2.5 font-mono text-[11px] leading-relaxed text-muted-foreground/80">
                    {SERVICE_NODES[0].network}（{SERVICE_NODES[0].ip}） · {SERVICE_NODES[0].coords}
                  </div>
                </details>
              </div>

              <ServiceNodeMap nodes={SERVICE_NODES} className="lg:col-span-5" />
            </div>

            {/* 其余节点：弱化、等宽紧凑，技术细节默认收起 */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SERVICE_NODES.slice(1).map((node) => (
                <div
                  key={node.id}
                  id={`node-${node.id}`}
                  className="scroll-mt-24 rounded-2xl border border-foreground/10 bg-card p-4 shadow-sm transition-colors target:border-primary/60"
                >
                  <div className="flex items-center gap-2">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-secondary text-[11px] font-semibold text-muted-foreground">
                      {node.id}
                    </span>
                    <h4 className="text-sm font-semibold text-foreground">{node.name}</h4>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {node.summary}
                  </p>
                  <p className="mt-2 text-[11px] text-muted-foreground/70">{node.location}</p>
                  <details className="mt-3 border-t border-foreground/10 pt-2.5">
                    <summary className="cursor-pointer text-[11px] text-muted-foreground hover:text-foreground">
                      技术信息
                    </summary>
                    <div className="mt-2 font-mono text-[10px] leading-relaxed text-muted-foreground/80">
                      <div className="whitespace-nowrap">{node.network}</div>
                      <div className="whitespace-nowrap">{node.ip}</div>
                      <div>{node.coords}</div>
                    </div>
                  </details>
                </div>
              ))}
            </div>

            <div className="mt-10 border-t border-foreground/10 pt-6">
              <h3 className="text-sm font-semibold text-foreground">为我们提供服务的服务商</h3>
              <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
                {PROVIDERS.map((provider) => (
                  <li
                    key={provider.name}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-foreground/10 py-2.5 text-xs"
                  >
                    <span className="w-32 shrink-0 font-medium text-foreground">
                      {provider.name}
                    </span>
                    <span className="flex flex-wrap gap-1.5">
                      {provider.services.map((service) => (
                        <span
                          key={service}
                          className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground"
                        >
                          {service}
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* -------------- 03 怎么找到我们 -------------- */}
          <section id="contact" className="mt-16 scroll-mt-24 md:mt-24">
            <div className="mb-8">
              <p className={SECTION_LABEL}>03 / Contact</p>
              <h2 className={SECTION_TITLE}>怎么找到我们</h2>
            </div>
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h3 className="text-sm font-semibold text-foreground">联系方式</h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {CONTACT_METHODS.map((method) => {
                    const Icon = method.icon;
                    return (
                      <a
                        key={method.name}
                        href={method.href}
                        target={method.external ? "_blank" : undefined}
                        rel={method.external ? "noopener noreferrer" : undefined}
                        className="group flex items-center gap-3 rounded-xl bg-secondary/50 px-3.5 py-3 transition-colors hover:bg-secondary"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-foreground">{method.name}</div>
                          <div className="truncate font-mono text-[11px] text-muted-foreground">
                            {method.value}
                          </div>
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" />
                      </a>
                    );
                  })}
                </div>
                <div className="mt-6 border-t border-foreground/10 pt-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Clock className="h-4 w-4 text-primary" />
                    支持时间
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-foreground">
                    周一至周四 16:50–19:00｜周五 11:50–22:30｜周六 07:30–22:30｜周日 07:30–19:00
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    仅为规定时间，请以实际安排为准；调休日和节假日看具体安排。
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                    <span>已运营</span>
                    <RunningDuration format="normal" size="sm" className="text-foreground" />
                  </div>
                </div>
              </div>
              <div className="lg:col-span-5">
                <h3 className="text-sm font-semibold text-foreground">公开可查的依据</h3>
                <ul className="mt-3 divide-y divide-foreground/10 border-y border-foreground/10">
                  {TRUST.map((item) => {
                    const Icon = item.icon;
                    const cls =
                      "group flex items-center gap-3 py-3 text-xs transition-colors hover:text-foreground";
                    const content = (
                      <>
                        <Icon className="h-4 w-4 shrink-0 text-primary/80" />
                        <span className="font-medium text-foreground">{item.title}</span>
                        <span className="ml-auto text-right text-muted-foreground">
                          {item.detail}
                        </span>
                        <ArrowUpRight className="h-3 w-3 shrink-0 text-muted-foreground group-hover:text-foreground" />
                      </>
                    );
                    return (
                      <li key={item.title}>
                        {item.external ? (
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cls}
                          >
                            {content}
                          </a>
                        ) : (
                          <Link href={item.href} className={cls}>
                            {content}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </section>

          {/* -------------- 最终 CTA -------------- */}
          <section className="mt-16 md:mt-24">
            <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-accent/20 p-8 text-center shadow-sm md:p-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-32 -right-16 h-80 w-80 rounded-full bg-primary/12 blur-[90px]"
              />
              <div className="relative">
                <p className={SECTION_LABEL}>Join the world</p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  想来玩，现在就能进<span className="text-primary">.</span>
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  复制服务器地址填进 Minecraft「添加服务器」，或者加群找人一起开荒。
                </p>
                <div className="mt-6 flex justify-center">
                  <ServerIpBox />
                </div>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button asChild size="lg" className="h-11 rounded-xl px-5">
                    <a href={QQ_GROUP_URL} target="_blank" rel="noopener noreferrer">
                      加入 QQ 群 <ArrowUpRight />
                    </a>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="h-11 rounded-xl px-5">
                    <Link href="/downloads">
                      下载客户端 <ArrowRight />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
