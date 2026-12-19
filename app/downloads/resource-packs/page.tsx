import type { Metadata } from "next";
import { PageHeader, ContentContainer } from "@/components/page-primitives";
import { HelpSection } from "@/components/help-section";
import { ResourcePackCard } from "@/components/resource-pack-card";
import { RESOURCE_PACKS } from "@/lib/resource-packs";
import { BRAND_ASSETS } from "@/lib/brand";

export const metadata: Metadata = {
  title: "资源包下载 - EndlessPixel Minecraft 服务器",
  description:
    "下载 EndlessPixel 成就语言包、模组语言包与 Vane 自定义物品材质包。语言包按需安装，材质包按需安装。",
  keywords: [
    "Minecraft资源包",
    "成就语言包",
    "模组语言包",
    "Xaero 汉化",
    "物品材质包",
    "EndlessPixel",
    "资源包下载",
  ],
  alternates: { canonical: "https://www.endlesspixel.cn/downloads/resource-packs/" },
  openGraph: {
    title: "资源包下载 | EndlessPixel Minecraft 服务器",
    description: "成就语言包、模组语言包与自定义物品贴图，按需安装。",
    url: "https://www.endlesspixel.cn/downloads/resource-packs/",
    images: [{ url: "/banner.jpg", width: 1200, height: 630, alt: "EndlessPixel 资源包下载" }],
  },
  icons: { icon: BRAND_ASSETS.faviconIco },
};

export default function ResourcePacksPage() {
  return (
    <ContentContainer className="py-8">
      <PageHeader
        title="资源包下载"
        description="成就语言包、Xaero 模组汉化与自定义物品贴图都在这里，按需安装。"
      />

      <div className="mb-10 rounded-2xl border border-foreground/8 bg-secondary/40 p-5 text-sm leading-relaxed text-muted-foreground">
        下载后把 zip 放进游戏目录的{" "}
        <code className="rounded bg-secondary px-1.5 py-0.5">resourcepacks</code>{" "}
        文件夹，启动游戏后在「资源包」页面启用即可。成就语言包进服时一般会由服务器自动下发，只有自动下载失败才需要手动安装；BBE、Xaero
        等模组语言包和物品材质包完全可选，不装也能正常游玩。
      </div>

      <div className="mb-16 grid gap-6 md:grid-cols-2">
        {RESOURCE_PACKS.map((pack) => (
          <ResourcePackCard key={pack.id} pack={pack} />
        ))}
      </div>

      <HelpSection />
    </ContentContainer>
  );
}
