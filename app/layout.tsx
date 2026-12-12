import type { Metadata, Viewport } from "next";
import { BRAND_ASSETS, BRAND_DOMAIN, BRAND_STUDIO_NAME } from "@/lib/brand";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Noto_Sans_SC } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { AppearanceProvider } from "@/lib/appearance-context";
import { AppearanceSettingsManager } from "@/components/appearance-settings-container";
import Script from "next/script";
import clsx from "clsx";
import { MotionConfig } from "framer-motion";
import "./globals.css";
import FloatActions from "@/components/float-actions";
import { MouseTrailWrapper } from "@/components/mouse-trail-wrapper";
import { Navigation } from "@/components/navigation";
import Footer from "@/components/footer";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";

// 加载 Noto Sans SC 字体
const notoSansSC = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-noto-sans-sc",
});

// 常量统一管理
const BRAND_NAME = BRAND_STUDIO_NAME;
const CURRENT_YEAR = new Date().getFullYear().toString();
const DOMAIN = BRAND_DOMAIN;
const LOGO = `${DOMAIN}${BRAND_ASSETS.logo}`;
const BANNER_IMAGE = `${DOMAIN}${BRAND_ASSETS.banner}`;

// 官方社交矩阵
const SOCIAL_LINKS = {
  bilibili: "https://space.bilibili.com/3546799478409405",
  kuaishou: "https://www.kuaishou.com/profile/3xth2cp4jf5ha6c",
  github: "https://github.com/EndlessPixel",
  gitee: "https://gitee.com/system_mini",
  codeberg: "https://codeberg.org/system_mini",
  discord: "https://discord.gg/k63hRWt3fF",
  facebook: "https://www.facebook.com/system_mini/",
  twitch: "https://www.twitch.tv/system_mini",
  youtube: "https://www.youtube.com/channel/UCMhwQrCnysEi0z0PTB655Eg",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1.0,
  maximumScale: 5.0,
  userScalable: true,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(DOMAIN),
  title: {
    default: "EndlessPixel - 免费纯净Minecraft Java服务器 | 1.7.2-26.4",
    template: "%s | EndlessPixel - 免费MC服务器",
  },
  description:
    "EndlessPixel 是免费纯净的 Minecraft Java 服务器，支持 1.7.2-26.4 版本，用 Purpur 核心运行，不收费、没广告。",
  keywords: [
    "Minecraft",
    "Minecraft服务器",
    "免费MC服务器",
    "Java版服务器",
    "Purpur核心",
    "我的世界公益服",
    "EndlessPixel",
    "跨多版本服务器",
    "26.3",
    "26.4",
    "无尽像素",
  ],
  authors: [{ name: BRAND_NAME }],
  creator: BRAND_NAME,
  publisher: BRAND_NAME,
  alternates: {
    canonical: DOMAIN,
  },

  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: DOMAIN,
    siteName: "EndlessPixel",
    title: "EndlessPixel - 免费纯净Minecraft Java服务器 | 1.7.2-26.4",
    description:
      "免费Minecraft Java服务器，支持1.7.2-26.4版本，Purpur核心+Discord社区，无付费无广告！",
    images: [
      {
        url: BANNER_IMAGE,
        width: 1200,
        height: 630,
        alt: "EndlessPixel 服务器横幅",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EndlessPixel - 免费纯净Minecraft Java服务器 | 1.7.2-26.4",
    description: "免费MC Java服务器，支持1.7.2-26.4，无付费无广告！",
    images: [BANNER_IMAGE],
  },

  icons: {
    icon: [
      { url: BRAND_ASSETS.iconPng, type: "image/png", sizes: "256x256" },
      { url: BRAND_ASSETS.faviconIco, type: "image/x-icon" },
    ],
    apple: [
      {
        url: BRAND_ASSETS.appleTouchIcon,
        sizes: "180x180",
        type: "image/png",
        rel: "apple-touch-icon",
      },
    ],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

// 结构化数据 注入全站社交矩阵 sameAs
const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "EndlessPixel",
    url: DOMAIN,
    logo: LOGO,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "客服社区",
      url: `${DOMAIN}/contact`,
    },
    sameAs: [
      SOCIAL_LINKS.bilibili,
      SOCIAL_LINKS.kuaishou,
      SOCIAL_LINKS.github,
      SOCIAL_LINKS.gitee,
      SOCIAL_LINKS.codeberg,
      SOCIAL_LINKS.discord,
      SOCIAL_LINKS.facebook,
      SOCIAL_LINKS.twitch,
      SOCIAL_LINKS.youtube,
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "EndlessPixel",
    url: DOMAIN,
    potentialAction: {
      "@type": "SearchAction",
      target: `${DOMAIN}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "GameServer",
    name: "EndlessPixel Minecraft 服务器",
    url: DOMAIN,
    game: {
      "@type": "VideoGame",
      name: "Minecraft",
      genre: "Sandbox",
      gamePlatform: ["PC", "Java Edition"],
    },
    serverStatus: "Online",
    playersOnline: 0,
    maximumAttendance: 200,
    address: [
      {
        "@type": "ContactPoint",
        contactType: "游戏服务器地址",
        url: "mc.endlesspixel.cn",
      },
    ],
  },
];

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="zh-CN"
      className={clsx(GeistSans.variable, GeistMono.variable, notoSansSC.variable)}
      suppressHydrationWarning
    >
      <head>
        <link rel="canonical" href={DOMAIN} />
        <meta name="referrer" content="no-referrer" />
        <meta name="msvalidate.01" content="B9D8B7001682D3FB5F699A38C4C6DAF4" />
        <meta name="copyright" content={`© ${CURRENT_YEAR} ${BRAND_NAME}`} />
        <link
          rel="preload"
          href="/fonts/ChillReunion_Round.otf"
          as="font"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/BlackSugarPlumCandy-Bold.ttf"
          as="font"
          crossOrigin="anonymous"
        />
        <link rel="preload" href="/fonts/XiaolaiSC-Regular.ttf" as="font" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <noscript>
          本站部分功能需要JavaScript支持，请启用JS以获得最佳体验。
          <br />
          Some features of this site require JavaScript. Please enable JS for the best experience.
        </noscript>

        {/* JSON-LD 结构化数据 */}
        {jsonLd.map((ld, index) => (
          <Script
            key={index}
            id={`json-ld-${index}`}
            type="application/ld+json"
            strategy="afterInteractive"
          >
            {JSON.stringify(ld)}
          </Script>
        ))}

        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {/* reducedMotion="user"：系统开启「减弱动态效果」时，
              framer-motion 自动停用位移/缩放类动画，仅保留透明度过渡 */}
          <MotionConfig reducedMotion="user">
            <AppearanceProvider>
              {/* 全局鼠标拖影特效，根据用户设置条件渲染 */}
              <MouseTrailWrapper />

              {/* 全站统一外壳：导航栏 / 主内容 / 底部栏
                  各页面无需再各自引入 Navigation 与 Footer */}
              <AppearanceSettingsManager>
                <Navigation />
                <ErrorBoundary>
                  {children}
                  <FloatActions />
                </ErrorBoundary>
                <Toaster />
                <Footer />
                <SpeedInsights />
                <Analytics />
              </AppearanceSettingsManager>
            </AppearanceProvider>
          </MotionConfig>
        </ThemeProvider>
      </body>
    </html>
  );
}
