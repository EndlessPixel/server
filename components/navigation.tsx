"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ElementType } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  Download,
  Activity,
  Users,
  Home,
  ChevronRight,
  Search,
  Settings,
  GraduationCap,
  ChevronDown,
  Package,
  Palette,
  Rocket,
  Radio,
  Images,
  FileText,
  ShieldCheck,
  FolderOpen,
  Blocks,
  GitBranch,
  History,
  HeartHandshake,
} from "lucide-react";
import { cn } from "@/lib/utils";
import LoginButton from "@/components/login";
import { useAppearance } from "@/lib/appearance-context";
import { useAppearanceSettings } from "@/components/appearance-settings-container";
import { BrandLogo } from "@/components/brand-logo";

function useLockBody(lock: boolean) {
  useEffect(() => {
    if (!lock) return;
    const origin = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = origin;
    };
  }, [lock]);
}

const BREADCRUMB_LABELS: Record<string, string> = {
  downloads: "下载",
  launcher: "启动器",
  modpack: "整合包",
  modpack_app: "整合包下载工具",
  "resource-packs": "资源包",
  custom_downloads: "资源合集",
  status: "服务状态",
  mcserverstatus: "MC 服务器状态",
  about: "关于我们",
  repository: "仓库信息",
  gallery: "玩家图册",
  live: "服务器实况",
  quiz: "服务器考试",
  skin: "皮肤预览",
  join: "加入我们",
  changelog: "更新日志",
  terms: "用户协议",
  privacy: "隐私政策",
  login: "登录",
  profile: "个人主页",
  issues: "问题反馈",
};

const formatLabel = (s: string) =>
  BREADCRUMB_LABELS[s] ?? s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const MotionLink = motion.create(Link);

function ExplorerBar() {
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const [editMode, setEditMode] = useState(false);
  const [inputValue, setInputValue] = useState(pathname);
  const [saying, setSaying] = useState("");
  const [displaySaying, setDisplaySaying] = useState("");
  const [isSayingLoading, setIsSayingLoading] = useState(true);
  const [isFlickering, setIsFlickering] = useState(false);
  const clickTimer = useRef<NodeJS.Timeout | null>(null);
  const typingTimer = useRef<NodeJS.Timeout | null>(null);
  const { settings } = useAppearance();

  const startTypingEffect = useCallback((text: string) => {
    if (typingTimer.current) clearTimeout(typingTimer.current);
    setDisplaySaying("");
    let index = 0;
    const typeChar = () => {
      if (index < text.length) {
        setDisplaySaying((prev) => prev + text.charAt(index));
        index++;
        typingTimer.current = setTimeout(typeChar, 50 + Math.random() * 50);
      }
    };
    setTimeout(typeChar, 10);
  }, []);

  const fetchSaying = useCallback(async () => {
    setIsSayingLoading(true);
    setIsFlickering(true);
    setDisplaySaying("");

    let newSaying = "无法加载";
    try {
      const res = await fetch("https://uapis.cn/api/v1/saying");
      const data: { text?: string } = await res.json();
      newSaying = data?.text || "无法加载";
    } catch {
      newSaying = "无法加载";
    }

    setSaying(newSaying);
    setIsSayingLoading(false);
    setTimeout(() => {
      setIsFlickering(false);
      startTypingEffect(newSaying);
    }, 300);
  }, [startTypingEffect]);

  useEffect(() => {
    fetchSaying();
    return () => {
      if (clickTimer.current) clearTimeout(clickTimer.current);
      if (typingTimer.current) clearTimeout(typingTimer.current);
    };
  }, [fetchSaying]);

  const handleSayingClick = () => {
    if (clickTimer.current) clearTimeout(clickTimer.current);
    clickTimer.current = setTimeout(() => {
      if (!isSayingLoading) fetchSaying();
    }, 500);
  };

  useEffect(() => setInputValue(pathname), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "l") {
        e.preventDefault();
        setEditMode(true);
        setTimeout(() => inputRef.current?.select(), 50);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const enterEdit = () => {
    setEditMode(true);
    setTimeout(() => inputRef.current?.select(), 50);
  };

  const exitEdit = () => setEditMode(false);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      router.push(inputValue.trim() || "/");
      exitEdit();
    }
    if (e.key === "Escape") {
      setInputValue(pathname);
      exitEdit();
    }
  };

  const crumbs = pathname
    .split("/")
    .filter(Boolean)
    .reduce<Array<{ href: string; label: string }>>(
      (acc, seg) => {
        const parent = acc.at(-1)?.href || "/";
        const href = (parent.endsWith("/") ? parent : parent + "/") + seg;
        acc.push({ href, label: formatLabel(seg) });
        return acc;
      },
      [{ href: "/", label: "首页" }],
    );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex h-12 items-center gap-4">
        {settings.showBreadcrumb && !editMode && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            {crumbs.map((c, i) =>
              i === crumbs.length - 1 ? (
                <motion.div
                  key={c.href}
                  className="flex items-center gap-1.5 font-medium text-foreground"
                  whileHover={{ scale: 1.03 }}
                >
                  <span className="max-w-48 truncate" aria-current="page">
                    {c.label}
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  key={c.href}
                  className="flex items-center gap-1.5 transition-colors"
                  whileHover={{ scale: 1.03 }}
                >
                  <Link
                    href={c.href}
                    className="flex cursor-pointer items-center gap-1.5 hover:text-foreground"
                  >
                    <span className="max-w-48 truncate">{c.label}</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40" />
                  </Link>
                </motion.div>
              ),
            )}
          </div>
        )}

        {settings.showAddressBar && (
          <div className="relative max-w-2xl flex-1">
            {editMode ? (
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={onKeyDown}
                  onBlur={exitEdit}
                  className="h-9 w-full rounded-lg bg-secondary pr-4 pl-10 text-sm text-foreground shadow-sm transition-colors duration-200 focus:ring-2 focus:ring-ring/30 focus:outline-none"
                  autoFocus
                  placeholder="请输入内容"
                  type="text"
                />
              </div>
            ) : (
              <div
                className="relative flex h-9 w-full cursor-pointer items-center rounded-lg bg-secondary transition-colors duration-200 hover:bg-secondary/70"
                onClick={enterEdit}
              >
                <div className="absolute left-4 flex items-center gap-2 text-sm text-muted-foreground">
                  <Search className="h-4 w-4" />
                  <span>单击地址栏或按 Ctrl+L 输入路径</span>
                </div>
              </div>
            )}
          </div>
        )}

        {settings.showSaying && (
          <div
            onClick={handleSayingClick}
            className={`mx-auto max-w-[40%] cursor-pointer truncate py-2 text-center text-xs whitespace-normal text-muted-foreground transition-all hover:text-foreground ${isFlickering ? "animate-pulse opacity-50" : ""} `}
          >
            {isSayingLoading ? (
              <Skeleton className="mx-auto h-3 w-40 rounded-full" />
            ) : (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                {displaySaying || saying}
              </motion.span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ExplorerBar;

type NavChild = { href: string; label: string; icon: ElementType };
/** 有 href 就是单链接；有 children 则是下拉分组（联合类型让 TS 能区分两者） */
type NavItem =
  | { label: string; icon: ElementType; href: string; children?: undefined }
  | { label: string; icon: ElementType; href?: undefined; children: NavChild[] };

/**
 * 导航分区。
 *
 * 站点页面已经有二十多个，一级导航平铺开又长又乱 —— 所以按**功能域**分组：
 * 下载（拿资源）、站点（看运行状况与数据）、玩家（玩家内容与互动）、关于（站点信息与条款）。
 * 每组第一项是该域的总览页，避免总览页在导航里没有入口。
 * 一级只保留 5 项。
 */
const NAV_ITEMS: NavItem[] = [
  { label: "首页", href: "/", icon: Home },
  {
    label: "下载",
    icon: Download,
    children: [
      { href: "/downloads", label: "资源下载", icon: FolderOpen },
      { href: "/downloads/modpack", label: "整合包", icon: Package },
      { href: "/downloads/resource-packs", label: "资源包", icon: Palette },
      { href: "/downloads/launcher", label: "启动器", icon: Rocket },
      { href: "/downloads/custom_downloads", label: "资源合集", icon: Blocks },
    ],
  },
  {
    label: "站点",
    icon: Activity,
    children: [
      { href: "/status", label: "服务器状态", icon: Activity },
      { href: "/live", label: "服务器实况", icon: Radio },
      { href: "/changelog", label: "更新日志", icon: History },
    ],
  },
  {
    label: "玩家",
    icon: Images,
    children: [
      { href: "/gallery", label: "玩家截图图册", icon: Images },
      { href: "/quiz", label: "服务器考试", icon: GraduationCap },
    ],
  },
  {
    label: "关于",
    icon: Users,
    children: [
      { href: "/about", label: "关于本站", icon: Users },
      { href: "/about/repository", label: "仓库信息", icon: GitBranch },
      { href: "/join", label: "加入我们", icon: HeartHandshake },
      { href: "/privacy", label: "隐私政策", icon: ShieldCheck },
      { href: "/terms", label: "服务条款", icon: FileText },
    ],
  },
];

/** 鼠标从按钮移向菜单时留出缓冲，避免经过空隙就立刻收回 */
const MENU_CLOSE_DELAY = 220;

/** 桌面端的下拉分组 */
function NavGroupMenu({ item }: { item: NavItem & { children: NavChild[] } }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const Icon = item.icon;

  const isActive = item.children.some(
    (c) => pathname === c.href || pathname.startsWith(`${c.href}/`),
  );

  const cancelClose = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), MENU_CLOSE_DELAY);
  }, [cancelClose]);

  useEffect(() => cancelClose, [cancelClose]);

  // 点击外部或按 Esc 立即关闭
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        cancelClose();
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        cancelClose();
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, cancelClose]);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => {
        cancelClose();
        setOpen(true);
      }}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        onClick={() => {
          cancelClose();
          setOpen((o) => !o);
        }}
        aria-haspopup="true"
        aria-expanded={open}
        className={cn(
          "flex min-w-20 flex-col items-center space-y-1 rounded-xl px-4 py-3 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
          isActive
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
        )}
      >
        <Icon className={cn("h-5 w-5", isActive && "scale-110")} aria-hidden="true" />
        <span className="flex items-center gap-0.5 text-sm font-medium">
          {item.label}
          <ChevronDown
            className={cn("h-3 w-3 transition-transform duration-200", open && "rotate-180")}
            aria-hidden="true"
          />
        </span>
        {isActive && (
          <motion.div
            className="h-1 w-5 rounded-full bg-foreground/30 dark:bg-foreground/20"
            layoutId="underline"
            aria-hidden="true"
          />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-1/2 z-50 w-56 -translate-x-1/2 pt-2"
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
          >
            <div
              className="rounded-2xl bg-popover/98 p-2 shadow-xl ring-1 ring-foreground/5 backdrop-blur-xl"
              role="menu"
            >
              {item.children.map((child) => {
                const ChildIcon = child.icon;
                const childActive = pathname === child.href;
                return (
                  <Link
                    key={child.href}
                    href={child.href}
                    role="menuitem"
                    onClick={() => {
                      cancelClose();
                      setOpen(false);
                    }}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors duration-200",
                      childActive
                        ? "bg-secondary text-foreground"
                        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                    )}
                  >
                    <ChildIcon className="h-4 w-4" aria-hidden="true" />
                    {child.label}
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Navigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  // 移动端分组折叠：默认展开当前页面所在分组，其余收起，避免一屏塞不下
  const [expandedGroup, setExpandedGroup] = useState<string | null>(() => {
    const current = NAV_ITEMS.find((item) =>
      item.children?.some((c) => pathname === c.href || pathname.startsWith(`${c.href}/`)),
    );
    return current?.label ?? null;
  });
  const { openSettings } = useAppearanceSettings();
  const { settings } = useAppearance();
  useLockBody(isMenuOpen);

  return (
    <>
      <nav className="glass-nav sticky top-0 z-40" role="navigation" aria-label="主导航">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-full h-16 bg-gradient-to-b from-background/75 via-background/20 to-transparent sm:h-20 dark:from-black/75 dark:via-black/30"
        />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <MotionLink
              href="/"
              className="flex items-center space-x-2 rounded-xl px-3 py-2 hover:bg-secondary/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              whileHover={{ scale: 1.03 }}
              aria-label="返回首页"
            >
              <BrandLogo variant="wordmark" />
            </MotionLink>

            <div className="hidden items-center space-x-1 md:flex" role="menubar">
              {NAV_ITEMS.map((item) => {
                if (item.children) {
                  return <NavGroupMenu key={item.label} item={item} />;
                }
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <MotionLink
                    key={item.href}
                    href={item.href}
                    role="menuitem"
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-w-20 flex-col items-center space-y-1 rounded-xl px-4 py-3 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                      isActive
                        ? "bg-secondary text-foreground"
                        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                    )}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Icon className={cn("h-5 w-5", isActive && "scale-110")} aria-hidden="true" />
                    <span className="text-sm font-medium">{item.label}</span>
                    {isActive && (
                      <motion.div
                        className="h-1 w-5 rounded-full bg-foreground/30 dark:bg-foreground/20"
                        layoutId="underline"
                        aria-hidden="true"
                      />
                    )}
                  </MotionLink>
                );
              })}
              <div className="mx-2 h-8 w-px bg-foreground/8" aria-hidden="true" />
              <button
                onClick={openSettings}
                className="flex h-11 w-11 items-center justify-center rounded-xl px-0 transition-colors duration-200 hover:bg-secondary/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                aria-label="打开外观设置"
                aria-haspopup="dialog"
              >
                <Settings className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              </button>
              {settings.showLoginButton && <LoginButton />}
            </div>

            <div className="flex items-center space-x-2 md:hidden">
              <button
                onClick={openSettings}
                className="flex h-11 w-11 items-center justify-center rounded-xl px-0 transition-colors duration-200 hover:bg-secondary/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                aria-label="打开外观设置"
                aria-haspopup="dialog"
              >
                <Settings className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              </button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsMenuOpen((o) => !o)}
                className="h-11 w-11 rounded-xl p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                aria-label={isMenuOpen ? "关闭菜单" : "打开菜单"}
                aria-expanded={isMenuOpen}
                aria-controls="mobile-menu"
              >
                {isMenuOpen ? (
                  <X className="h-5 w-5 text-foreground" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5 text-foreground" aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>
        </div>
        <div className="hidden bg-secondary/50 md:block dark:bg-secondary/30">
          <ExplorerBar />
        </div>
      </nav>
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
              onClick={() => setIsMenuOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              aria-hidden="true"
            />
            <motion.div
              id="mobile-menu"
              className="fixed inset-x-0 top-0 z-50 max-h-dvh overflow-y-auto overscroll-contain rounded-b-2xl bg-background/90 shadow-lg backdrop-blur-xl md:hidden"
              initial={{ y: "-100%" }}
              animate={{ y: 0 }}
              exit={{ y: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              role="menu"
              aria-label="移动端导航菜单"
            >
              <div className="space-y-1 px-4 pt-20 pb-6">
                {NAV_ITEMS.map((item, i) => {
                  if (item.children) {
                    const GroupIcon = item.icon;
                    const expanded = expandedGroup === item.label;
                    const hasActiveChild = item.children.some(
                      (c) => pathname === c.href || pathname.startsWith(`${c.href}/`),
                    );
                    return (
                      <motion.div
                        key={item.label}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 * i }}
                      >
                        <button
                          type="button"
                          role="menuitem"
                          aria-haspopup="true"
                          aria-expanded={expanded}
                          aria-controls={`mobile-nav-group-${i}`}
                          onClick={() => setExpandedGroup(expanded ? null : item.label)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                            hasActiveChild
                              ? "text-foreground"
                              : "text-muted-foreground hover:bg-secondary/60",
                          )}
                        >
                          <GroupIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="flex-1 font-medium">{item.label}</span>
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 shrink-0 transition-transform duration-200",
                              expanded && "rotate-180",
                            )}
                            aria-hidden="true"
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {expanded && (
                            <motion.div
                              id={`mobile-nav-group-${i}`}
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              {item.children.map((child) => {
                                const ChildIcon = child.icon;
                                const childActive = pathname === child.href;
                                return (
                                  <Link
                                    key={child.href}
                                    href={child.href}
                                    role="menuitem"
                                    aria-current={childActive ? "page" : undefined}
                                    onClick={() => setIsMenuOpen(false)}
                                    className={cn(
                                      "flex items-center gap-4 rounded-xl py-2.5 pr-4 pl-11 transition-colors duration-200",
                                      childActive
                                        ? "bg-secondary text-foreground"
                                        : "text-muted-foreground hover:bg-secondary/60",
                                    )}
                                  >
                                    <ChildIcon className="h-4 w-4" aria-hidden="true" />
                                    <span className="font-medium">{child.label}</span>
                                  </Link>
                                );
                              })}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  }
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <MotionLink
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => setIsMenuOpen(false)}
                      className={cn(
                        "flex items-center space-x-4 rounded-xl px-4 py-3 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                        isActive
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground hover:bg-secondary/60",
                      )}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 * i }}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      <div>
                        <div className="font-medium">{item.label}</div>
                      </div>
                    </MotionLink>
                  );
                })}
                {settings.showLoginButton && (
                  <div className="pt-2">
                    <LoginButton />
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
