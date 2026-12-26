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

const SECTION_LABEL = "text-[11px] font-semibold tracking-[0.2em] text-primary uppercase";
const SECTION_TITLE = "mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl";

export default function ResourcePacksPage() {
  return (
    <ContentContainer className="py-12 md:py-20">
      <PageHeader
        title="资源包下载"
        description="把 zip 放进游戏目录的 resourcepacks 文件夹，在游戏内启用即可；成就语言包通常进服时自动下发。"
      />

      <section className="mb-16">
        <p className={SECTION_LABEL}>01 / Packs</p>
        <h2 className={SECTION_TITLE}>资源包</h2>
        <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
          {RESOURCE_PACKS.map((pack) => (
            <ResourcePackCard key={pack.id} pack={pack} />
          ))}
        </ul>
      </section>

      <HelpSection />
    </ContentContainer>
  );
}
