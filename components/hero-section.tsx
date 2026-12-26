import Link from "next/link";
import {
  Armchair,
  Pickaxe,
  Sprout,
  Target,
  Trophy,
  Gem,
  Flag,
  Lock,
  Sparkles,
  DoorOpen,
  Wheat,
  Boxes,
  ExternalLink,
  ArrowRight,
  Cpu,
  Coins,
  Gamepad2,
  Heart,
  Users,
} from "lucide-react";
import ServerIpBox from "./server-ip-box";

const SIDE_KEYWORDS = [
  "原汁原味体验",
  "完全免费游玩",
  "离线模式",
  "1.7.2–26.3 全版本",
  "宽松规则",
  "活跃社区",
  "反作弊保护",
  "300+ 新结构",
  "1000+ 新成就",
];

const QUICK_LINKS = [
  { href: "/status", label: "服务器状态", icon: Cpu },
  { href: "/live", label: "服务器实况", icon: Gamepad2 },
  { href: "/downloads/modpack", label: "官方整合包", icon: Coins },
  { href: "/gallery", label: "玩家截图册", icon: Heart },
];

const SCENES = [
  {
    title: "交互体验",
    items: [
      {
        title: "席地而坐",
        description: "空手右击台阶或楼梯即可坐下，和好友一起赏日落。",
        icon: Armchair,
        href: "https://wiki.endlesspixel.cn/server_feature/interaction",
      },
      {
        title: "连锁采集",
        description: "潜行+工具即可连锁挖掘，最多 128 个方块瞬间收入背包。",
        icon: Pickaxe,
        href: "https://wiki.endlesspixel.cn/server_feature/interaction",
      },
      {
        title: "农田守护",
        description: "踩踏不再破坏耕地，让你的作物安全成长。",
        icon: Sprout,
        href: "https://wiki.endlesspixel.cn/server_feature/interaction",
      },
      {
        title: "双扇门",
        description: "两侧门板自动同步，右键或红石触发都会一起开合。",
        icon: DoorOpen,
        href: "https://wiki.endlesspixel.cn/server_feature/interaction",
      },
      {
        title: "更好的收获",
        description: "右键成熟作物即可收获并重新种植，还有机会多拿 1–3 件。",
        icon: Wheat,
        href: "https://wiki.endlesspixel.cn/server_feature/interaction",
      },
      {
        title: "箱子分类",
        description: "按下按钮，周围箱子自动整理，再也不用手动翻箱。",
        icon: Boxes,
        href: "https://wiki.endlesspixel.cn/server_feature/interaction",
      },
    ],
  },
  {
    title: "内容与探索",
    items: [
      {
        title: "千种结构",
        description: "300+ 新结构：雪山村落、地下城、空中遗迹……每次启程都有惊喜。",
        icon: Target,
        href: "https://wiki.endlesspixel.cn/server_feature/structure",
      },
      {
        title: "成就狂潮",
        description: "1000+ 全新成就，从骑马蹦极到击败巨型史莱姆，挑战永无止境。",
        icon: Trophy,
        href: "https://wiki.endlesspixel.cn/server_feature/achievement",
      },
      {
        title: "大师切割",
        description: "切石机新增 500+ 配方，木雕、基石、玻璃浮雕一键完成。",
        icon: Gem,
        href: "https://wiki.endlesspixel.cn/server_feature/cutter",
      },
    ],
  },
  {
    title: "安全与成长",
    items: [
      {
        title: "领地旗帜",
        description: "右键插旗即可创建领地，建筑与作物全程免疫他人破坏。",
        icon: Flag,
        href: "https://wiki.endlesspixel.cn/safe/dominion",
      },
      {
        title: "私人保险箱",
        description: "手持锁右击箱子即可上锁，只有你能查看，安心存放稀有装备。",
        icon: Lock,
        href: "https://wiki.endlesspixel.cn/safe/block_lock",
      },
      {
        title: "超限附魔",
        description: "突破 30 级上限，20+ 全新魔咒：连锁、时停、吸血……打造神级装备。",
        icon: Sparkles,
        href: "https://wiki.endlesspixel.cn/server_feature/enchant",
      },
    ],
  },
];

const STATS = [
  { label: "特色功能", value: "12+" },
  { label: "服务时间", value: "18/7" },
  { label: "稳定运行", value: "96.9%" },
  { label: "独特内容", value: "1800+" },
];

const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";

export function HeroSection() {
  return (
    <section className="py-12 md:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* -------------- Hero：非对称双栏 -------------- */}
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <aside className="lg:col-span-3">
            <p className={SECTION_LABEL}>EndlessPixel</p>
            <ul className="mt-5 divide-y divide-foreground/10 border-y border-foreground/10 text-sm text-muted-foreground">
              {SIDE_KEYWORDS.map((word) => (
                <li key={word} className="py-2.5">
                  {word}
                </li>
              ))}
            </ul>
          </aside>

          <div className="lg:col-span-9">
            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
              Minecraft 26.3 · 玩家自发社区
            </p>
            <h1 className="mt-5 text-5xl font-light tracking-tight text-foreground sm:text-6xl md:text-7xl">
              无尽像素
            </h1>
            <p className="mt-2 text-2xl font-light tracking-tight text-primary sm:text-3xl">
              Code Where You Play<span className="text-foreground">.</span>
            </p>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground">
              一个玩家自发组织的 Minecraft 社区。不用正版也能进服，想来随时加，怎么玩都行。
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/downloads"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                立即开始 <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="https://qm.qq.com/q/sFrax2Ilxe"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-foreground/20 px-6 text-sm font-medium text-foreground transition-colors hover:border-primary/50"
              >
                加入社区 <Users className="h-4 w-4" />
              </a>
            </div>

            <div className="mt-7">
              <ServerIpBox className="items-start" />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
              {QUICK_LINKS.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="inline-flex items-center gap-1.5 hover:text-foreground"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {link.label}
                  </Link>
                );
              })}
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              Ryzen 9 9950X · 12GB 真实占用
              <Link
                href="http://sys.epmc.qzz.io"
                target="_blank"
                className="ml-2 underline-offset-2 hover:text-foreground hover:underline"
              >
                查看监控 →
              </Link>
              <span className="mx-2 text-muted-foreground/50">·</span>
              <Link
                href="https://backup.epmc.qzz.io"
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-2 hover:text-foreground hover:underline"
              >
                查看存档备份 →
              </Link>
            </p>
          </div>
        </div>

        {/* -------------- 概览 -------------- */}
        <dl className="mt-16 grid grid-cols-2 gap-6 border-y border-foreground/10 py-8 sm:grid-cols-4">
          {STATS.map((stat) => (
            <div key={stat.label}>
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
              <dd className="mt-1 font-mono text-4xl font-light tracking-tight text-foreground tabular-nums">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>

        {/* -------------- 场景分节 -------------- */}
        <div className="mt-16 space-y-12">
          {SCENES.map((scene, index) => (
            <section key={scene.title}>
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h2 className="text-2xl font-light tracking-tight text-foreground">
                  {scene.title}
                </h2>
              </div>
              <ul className="mt-4 grid gap-x-10 sm:grid-cols-2">
                {scene.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.title} className="border-t border-foreground/10">
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-start gap-3 py-4"
                      >
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-medium text-foreground">{item.title}</h3>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {item.description}
                          </p>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        {/* -------------- 底部 CTA -------------- */}
        <div className="mt-20 border-t border-foreground/10 pt-12">
          <h2 className="text-3xl font-light tracking-tight text-foreground sm:text-4xl">
            来试试看吧<span className="text-primary">.</span>
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            服务器一直开着，下载客户端就能进，想认识人也欢迎加群。
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/downloads"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              下载客户端 <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="https://qm.qq.com/q/sFrax2Ilxe"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-foreground/20 px-6 text-sm font-medium text-foreground transition-colors hover:border-primary/50"
            >
              加入社区 <Users className="h-4 w-4" />
            </a>
            <Link
              href="/status"
              className="ml-1 text-xs text-muted-foreground hover:text-foreground"
            >
              查看服务器状态 →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
