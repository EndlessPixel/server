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
  /** 图标不走 Next 优化（如 raw.githubusercontent.com 在本地被解析为内网地址） */
  unoptimizedIcon?: boolean;
  file: string;
  /** 外部直链（语言包由 sys 域名或 GitHub Releases 提供），不显示 download 属性 */
  external?: boolean;
  /** 源码仓库地址，有则显示第二个按钮 */
  source?: string;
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
    id: "bbe-translations",
    name: "BBE-translations 语言包",
    version: "1.0.0",
    role: "BetterBlockEntities 非官方多语言翻译",
    description:
      "我们自己做的 BBE 翻译资源包：为 Minecraft Java 版模组 BetterBlockEntities 提供 36 种语言的非官方翻译，只包含语言文件，不含模组代码，也不会改动原版文本。需先安装 BBE 模组，再在资源包列表启用本包。",
    icon: "https://raw.githubusercontent.com/EndlessPixel/BBE-translations/main/resourcepack/pack.png",
    unoptimizedIcon: true,
    file: "https://github.com/EndlessPixel/BBE-translations/releases/download/1.0.0/BBE-translations-1.0.0.zip",
    source: "https://github.com/EndlessPixel/BBE-translations",
    external: true,
    size: "约 62 KB",
    format: "15-104",
    serverProvided: false,
  },
  {
    id: "xaero-lang",
    name: "Xaero 地图模组简体中文语言包",
    version: "1.0.0",
    role: "Xaero 系列模组汉化",
    description:
      "我们自己做的 Xaero 系列地图模组简体中文语言包，覆盖 Xaero's Minimap、World Map、XaeroPlus、playerposition 与 XaeroWorldMapEarth 的界面文本。只替换语言文件，不修改模组代码；需先安装对应模组，启用本包后将游戏语言切换为简体中文。",
    icon: "https://raw.githubusercontent.com/EndlessPixel/xaero-lang/main/resourcepack/pack.png",
    unoptimizedIcon: true,
    file: "https://github.com/EndlessPixel/xaero-lang/releases/download/1.0.0/xaero-lang-1.0.0.zip",
    source: "https://github.com/EndlessPixel/xaero-lang",
    external: true,
    size: "约 138 KB",
    format: "15-104",
    serverProvided: false,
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
    format: "69-97",
    serverProvided: false,
  },
  {
    id: "viabackwards-plus",
    name: "ViaBackwards Plus 材质包",
    version: "2.7.1",
    role: "旧客户端兼容物品贴图",
    description:
      "配合 ViaBackwards 插件使用：旧版本客户端也能连接较新的服务器。该材质包完全基于原版资源包机制重做，不需要安装任何模组，通过组件数据识别新版本物品并匹配模型与贴图（官方支持 1.21.4 至 1.21.11+）。请把它放在资源包列表最底层，这样上层资源包的贴图仍会覆盖它。1.21.4 支持需要 ViaBackwards 与 ViaVersion 5.9.0 或更高版本。这是社区粉丝项目，并非 ViaBackwards 团队官方附加组件；它只更新 2D 物品栏图标和手持 3D 模型，不会改变世界中方块或实体的贴图。",
    icon: "https://cdn.modrinth.com/data/v7n1ZsFg/24da56a38f0135c3c118f67c9fa6268f0ad8d655.png",
    file: "https://cdn.modrinth.com/data/v7n1ZsFg/versions/uKd900hN/ViaBackwards-Plus-v2-7.1.zip?mr_download_reason=standalone",
    external: true,
    size: "约 1.1 MB",
    format: "43-999（当前 98）",
    serverProvided: false,
  },
];
