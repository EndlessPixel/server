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
  Cpu,
  Coins,
  Gamepad2,
  Heart,
  Users,
  Shield,
  Zap,
  Crown,
  DoorOpen,
  Wheat,
  Boxes,
  Server,
  Package,
  ExternalLink,
  Rocket,
  TrendingUp,
  Award,
} from "lucide-react";
import ServerIpBox from "./server-ip-box";

const features = [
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
];

const stats = [
  { label: "特色功能", value: "12+", description: "精心设计" },
  { label: "服务时间", value: "18/7", description: "长时间服务" },
  { label: "优质体验", value: "96.9%", description: "稳定运行" },
  { label: "独特内容", value: "1800+", description: "丰富玩法" },
];

const coreFeatures = [
  { icon: Cpu, title: "离线模式", description: "支持所有客户端" },
  { icon: Coins, title: "完全免费", description: "无任何付费内容" },
  { icon: Gamepad2, title: "原汁原味", description: "保持原始平衡" },
  { icon: Heart, title: "宽松规则", description: "自由探索创造" },
  { icon: Users, title: "活跃社区", description: "友好的玩家" },
  { icon: Shield, title: "安全保障", description: "反作弊系统" },
];

const tagFeatures = [
  { icon: Zap, label: "原汁原味体验" },
  { icon: Coins, label: "完全免费游玩" },
  { icon: Crown, label: "自由探索创造" },
];

const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";
const SECTION_TITLE = "mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl";

export function HeroSection() {
  return (
    <section className="py-12 md:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* -------------- 顶部定位 -------------- */}
        <div className="text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-secondary/80 px-4 py-2 text-sm font-medium text-foreground/70">
            <span className="h-2 w-2 rounded-full bg-primary" />
            欢迎来到 Minecraft 26.4 新世界
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
            无尽像素 <span className="text-primary">|</span> EndlessPixel
            <span className="mt-3 block text-xl font-semibold text-muted-foreground sm:text-2xl">
              免费纯净的 Minecraft Java 服务器
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-4xl text-xl font-light text-muted-foreground sm:text-2xl">
            一个创造<span className="font-semibold text-foreground">无限可能</span>的 Minecraft
            服务器
          </p>
          <p className="mx-auto mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">
            一个玩家自发组织的 Minecraft Java 服务器，支持 1.7.2–26.4
            多版本直连，离线模式无需正版账号，完全免费、无广告，想来随时加。
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
            {tagFeatures.map((feature) => {
              const Icon = feature.icon;
              return (
                <span
                  key={feature.label}
                  className="inline-flex items-center gap-1.5 rounded-full bg-secondary/80 px-3 py-1.5"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {feature.label}
                </span>
              );
            })}
          </div>

          <div className="mt-8">
            <ServerIpBox />
          </div>

          <div className="mx-auto mt-6 grid max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
            <Link
              href="/status"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-sm font-medium text-background"
            >
              <Server className="h-4 w-4" /> 服务器状态
            </Link>
            <Link
              href="/live"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-secondary px-5 text-sm font-medium text-foreground"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
              服务器实况
            </Link>
            <Link
              href="/downloads/modpack"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-secondary px-5 text-sm font-medium text-foreground"
            >
              <Package className="h-4 w-4" /> 官方整合包
            </Link>
            <Link
              href="/gallery"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-secondary px-5 text-sm font-medium text-foreground"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              玩家截图册
            </Link>
          </div>

          <p className="mt-5 text-xs text-muted-foreground">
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

        {/* -------------- 核心特性 -------------- */}
        <div className="mt-16 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {coreFeatures.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-foreground/10 bg-card p-4 text-center"
              >
                <div className="mx-auto mb-3 grid h-9 w-9 place-items-center rounded-xl bg-secondary">
                  <Icon className="h-4.5 w-4.5 text-muted-foreground" />
                </div>
                <h2 className="text-sm font-semibold text-foreground">{feature.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{feature.description}</p>
              </div>
            );
          })}
        </div>

        {/* -------------- 概览 -------------- */}
        <div className="mt-16">
          <p className={SECTION_LABEL}>At a glance</p>
          <h2 className={SECTION_TITLE}>服务器概览</h2>
          <dl className="mt-6 grid grid-cols-2 gap-6 border-y border-foreground/10 py-6 sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                <dd className="mt-1 font-mono text-2xl font-bold text-foreground tabular-nums">
                  {stat.value}
                </dd>
                <dd className="mt-0.5 text-xs text-muted-foreground">{stat.description}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* -------------- 特色功能 -------------- */}
        <div className="mt-16">
          <p className={SECTION_LABEL}>Features</p>
          <h2 className={SECTION_TITLE}>服务器特色功能</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <a
                  key={feature.title}
                  href={feature.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3 rounded-2xl border border-foreground/10 bg-card p-5 transition-colors hover:border-primary/30"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary">
                    <Icon className="h-4.5 w-4.5 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-foreground">{feature.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" />
                </a>
              );
            })}
          </div>
        </div>

        {/* -------------- 底部 CTA -------------- */}
        <div className="mt-16 border-t border-foreground/10 pt-10 text-center">
          <Award className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            来试试看吧
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            服务器一直开着，下载客户端就能进，想认识人也欢迎加群。
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/downloads"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-foreground px-6 text-sm font-medium text-background"
            >
              <Rocket className="h-4 w-4" /> 下载客户端
            </Link>
            <Link
              href="/status"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-secondary px-6 text-sm font-medium text-foreground"
            >
              <TrendingUp className="h-4 w-4" /> 查看状态
            </Link>
            <a
              href="https://qm.qq.com/q/sFrax2Ilxe"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-secondary px-6 text-sm font-medium text-foreground"
            >
              <Heart className="h-4 w-4" /> 加入社区
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
