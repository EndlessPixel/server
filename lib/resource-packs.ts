import { BRAND_ASSETS } from "@/lib/brand";

/** 资源包下载页的数据源。站点托管的文件放在 public/resource-packs/ 下。 */
export type ResourcePack = {
  id: string;
  name: string;
  version: string;
  /** 一句话定位，显示在标题下方 */
  role: string;
  description: string;
  icon: string;
  file: string;
  /** 外部直链（语言包由 sys 域名提供），不显示 download 属性 */
  external?: boolean;
  /** 给人看的文件大小 */
  size: string;
  /** 资源包格式版本，来自 pack.mcmeta */
  format: string;
  /** 服务器是否会主动下发 */
  serverProvided: boolean;
};

export const RESOURCE_PACKS: ResourcePack[] = [
  {
    id: "epalp",
    name: "EndlessPixel 成就语言包",
    version: "3.0",
    role: "成就语言包",
    description:
      "把服务器成就与进度文本翻译成中文。进服时通常会自动下发；如果游戏里下载失败，可以从这里手动下载并启用。",
    // 压缩包里的 pack.png 就是站徽，直接复用品牌资源，不再单独提取
    icon: BRAND_ASSETS.iconPng,
    file: "https://sys.epmc.qzz.io/public/EPALP-3.0.zip",
    external: true,
    size: "约 147 KB",
    format: "69+",
    serverProvided: true,
  },
  {
    id: "vane-items",
    name: "Vane 物品材质包",
    version: "1.0",
    role: "自定义物品贴图",
    description:
      "EndlessPixel 特供版，安装后才会显示服务器自定义物品贴图。不装也能正常游玩，服务器不会强制安装。",
    icon: "/resource-packs/vane-item-textures.png",
    file: "/resource-packs/VaneResourcePack-for-EndlessPixel-1.0.zip",
    size: "约 75 KB",
    format: "69–97",
    serverProvided: false,
  },
];
