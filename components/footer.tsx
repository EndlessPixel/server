"use client";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import {
  Archive,
  Server,
  Heart,
  ExternalLink,
  Users,
  Download,
  BookOpen,
  Eye,
  ChevronRight,
  Activity,
  Images,
  Code,
} from "lucide-react";
import { RunningDuration } from "./running-duration";
import { PixelFooterSky } from "@/components/pixel-footer-sky";

type SocialLink = { icon: React.ElementType; href: string; label: string };
type NavLink = {
  icon: React.ElementType;
  href: string;
  label: string;
  external?: boolean;
  title?: string;
};

const SocialLinks = ({ links }: { links: SocialLink[] }) => (
  <div className="flex flex-wrap gap-3">
    {links.map((social) => {
      const Icon = social.icon;
      return (
        <a
          key={social.label}
          href={social.href}
          target="_blank"
          rel="noopener noreferrer"
          className="relative z-10 rounded-lg bg-white/10 p-2 transition-all duration-200 hover:scale-110 hover:bg-white/20"
          title={social.label}
        >
          <Icon className="h-5 w-5 text-white/60 hover:text-white" />
        </a>
      );
    })}
  </div>
);

const NavLinks = ({ links }: { links: NavLink[] }) => (
  <ul className="space-y-0.5">
    {links.map((link) => {
      const Icon = link.icon;
      return (
        <li key={link.label}>
          {link.external ? (
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              title={link.title}
              className="flex items-center justify-between rounded-lg px-3 py-2 text-white/50 transition-colors duration-200 hover:bg-white/6 hover:text-white"
            >
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-white/30" />
                <span>{link.label}</span>
              </div>
              <ExternalLink className="h-3 w-3 text-white/20" />
            </a>
          ) : (
            <Link
              href={link.href}
              className="group flex items-center justify-between rounded-lg px-3 py-2 text-white/50 transition-colors duration-200 hover:bg-white/6 hover:text-white"
            >
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-white/30" />
                <span>{link.label}</span>
              </div>
              <ChevronRight className="h-3 w-3 text-white/20 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
            </Link>
          )}
        </li>
      );
    })}
  </ul>
);

const BrandFooterIdentity = () => {
  return (
    <BrandLogo className="mb-6">
      <h2 className="text-3xl font-bold tracking-tight text-white">EndlessPixel</h2>
    </BrandLogo>
  );
};

const Copyright = ({ startYear = 2024 }: { startYear?: number }) => {
  const currentYear = new Date().getFullYear();
  return (
    <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-white/6 pt-6 text-sm text-white/30 sm:flex-row">
      <span className="drop-shadow-[0_1px_8px_rgba(0,0,0,0.95)]">
        &copy; {startYear}
        {currentYear > startYear ? `–${currentYear}` : ""} EndlessPixel Studio
        <span className="sr-only">
          本工作室与杭州无尽像素科技有限公司（成立时间：2025-08-26，统一社会信用代码：91330106MAEUDLLYXY）无任何隶属、投资或合作关系，请勿将本工作室与该公司混淆，仅因意外重名导致。
        </span>
      </span>
      <div className="flex items-center gap-2 drop-shadow-[0_1px_8px_rgba(0,0,0,0.95)]">
        <span>Made with</span>
        <Heart className="h-4 w-4 text-white/30" />
        <span>by community</span>
      </div>
    </div>
  );
};

export function Footer() {
  const socialLinks: SocialLink[] = [
    {
      icon: () => (
        <img src="https://cdn.simpleicons.org/github/white" width="18" height="18" alt="GitHub" />
      ),
      href: "https://github.com/EndlessPixel",
      label: "GitHub",
    },
    {
      icon: () => (
        <img src="https://cdn.simpleicons.org/qq/white" width="18" height="18" alt="QQ群" />
      ),
      href: "https://qm.qq.com/q/sFrax2Ilxe",
      label: "QQ群",
    },
    {
      icon: () => (
        <img src="https://cdn.simpleicons.org/discord/white" width="18" height="18" alt="Discord" />
      ),
      href: "https://discord.gg/k63hRWt3fF",
      label: "Discord",
    },
    {
      icon: () => (
        <img
          src="https://cdn.simpleicons.org/bilibili/white"
          width="18"
          height="18"
          alt="Bilibili"
        />
      ),
      href: "https://space.bilibili.com/3546799478409405",
      label: "Bilibili",
    },
    {
      icon: () => (
        <img src="https://cdn.simpleicons.org/kuaishou/white" width="18" height="18" alt="快手" />
      ),
      href: "https://kuaishou.cn/profile/3xth2cp4jf5ha6c",
      label: "快手",
    },
    {
      icon: () => (
        <img src="https://cdn.simpleicons.org/twitch/white" width="18" height="18" alt="Twitch" />
      ),
      href: "https://www.twitch.tv/system_mini",
      label: "Twitch",
    },
    {
      icon: () => <img src="https://cdn.simpleicons.org/x/white" width="18" height="18" alt="X" />,
      href: "https://x.com/system_mini",
      label: "X",
    },
    {
      icon: () => (
        <img src="https://cdn.simpleicons.org/youtube/white" width="18" height="18" alt="YouTube" />
      ),
      href: "https://www.youtube.com/channel/UCMhwQrCnysEi0z0PTB655Eg",
      label: "YouTube",
    },
  ];

  const navLinks: NavLink[] = [
    { icon: Activity, href: "/live", label: "服务器实况" },
    { icon: Images, href: "/gallery", label: "玩家图册" },
    { icon: Download, href: "/downloads", label: "资源下载" },
    { icon: Eye, href: "/status", label: "服务器状态" },
    { icon: Users, href: "/about", label: "关于我们" },
    {
      icon: Code,
      href: "https://github.com/EndlessPixel/server",
      label: "官网代码仓库",
      external: true,
    },
    {
      icon: BookOpen,
      href: "https://wiki.endlesspixel.cn",
      label: "Wiki 百科",
      external: true,
    },
    {
      icon: Server,
      href: "http://sys.epmc.qzz.io",
      label: "状态监控",
      external: true,
    },
    {
      icon: Archive,
      href: "https://backup.epmc.qzz.io",
      label: "查看存档备份",
      external: true,
      title: "旧版本备份包仍保留在 github.com/EndlessPixel/EndlessPixel-World-Backup，仅不再更新",
    },
  ];

  return (
    <footer className="relative overflow-hidden bg-black text-white">
      {/* 底栏像素流星背景 */}
      <PixelFooterSky pixel={4} />

      {/* 顶部渐隐：和主页面柔和衔接 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-1 h-24 bg-linear-to-b from-black to-transparent" />

      {/* 底部暗角：版权/链接区压暗，保证可读 */}
      <div className="pointer-events-none absolute inset-0 z-1 bg-[radial-gradient(ellipse_at_50%_100%,transparent_35%,rgba(0,0,0,0.75)_100%)]" />

      {/* 内容层，永远在背景与遮罩之上 */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          {/* 左侧品牌区 */}
          <div className="space-y-4">
            <BrandFooterIdentity />
            <p className="max-w-md text-sm leading-relaxed text-white/40">
              EndlessPixel 是一群喜欢 Minecraft 的玩家凑在一起搭的服务器，不收费，想玩随时来。
            </p>
            <SocialLinks links={socialLinks} />
            <p className="text-sm text-white/30">服务器创立至今：</p>
            <RunningDuration />
          </div>

          {/* 右侧：2列导航 */}
          <div className="grid grid-cols-2 gap-8">
            <div>
              <h3 className="mb-4 text-base font-semibold tracking-tight text-white/60">
                快速导航
              </h3>
              <NavLinks links={navLinks.slice(0, 4)} />
            </div>
            <div>
              {/* 纯占位，与左栏标题对齐用；aria-hidden 避免读屏播报「空标题」 */}
              <h3
                aria-hidden="true"
                className="mb-4 text-base font-semibold tracking-tight text-white/60"
              >
                &nbsp;
              </h3>
              <NavLinks links={navLinks.slice(4)} />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/6 pt-6 text-sm text-white/30">
          <Link
            href="/terms"
            className="drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)] transition-colors duration-200 hover:text-white"
          >
            用户协议
          </Link>
          <Link
            href="/privacy"
            className="drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)] transition-colors duration-200 hover:text-white"
          >
            隐私政策
          </Link>
        </div>

        <Copyright startYear={2024} />
      </div>
    </footer>
  );
}

export default Footer;
