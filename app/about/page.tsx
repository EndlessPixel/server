import { Button } from "@/components/ui/button";
import { RunningDuration } from "@/components/running-duration";
import { AboutMcStatus } from "@/components/about-mc-status";
import ServerIpBox from "@/components/server-ip-box";
import { GithubIcon } from "@/components/icons";
import { BRAND_NAME } from "@/lib/brand";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Blocks,
  Camera,
  Clock,
  Cpu,
  FileText,
  Mail,
  MapPin,
  Server,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "关于我们 - EndlessPixel Minecraft 服务器",
  description:
    "了解 EndlessPixel 团队和我们的故事。一个玩家自发组织的 Minecraft 社区服务器，不收费、不用正版。",
  keywords: ["EndlessPixel团队", "关于我们", "服务器历史", "联系方式", "Minecraft社区"],
  openGraph: {
    title: "关于我们 | EndlessPixel Minecraft 服务器",
    description: "了解 EndlessPixel 团队和我们的故事。",
    url: "https://www.endlesspixel.cn/about",
    images: [{ url: "/og-about.jpg", width: 1200, height: 630, alt: "EndlessPixel 关于我们" }],
  },
  robots: { index: true, follow: true },
};

const COVER_URL =
  "https://www.minecraft.net/content/dam/minecraftnet/games/minecraft/key-art/MC-Downloadables_Image-0_15th-Anniversary_1110x624.jpg";

const QQ_GROUP_URL = "https://qm.qq.com/cgi-bin/qm/qr?k=870594910";

const AT_A_GLANCE = [
  { value: "2024.09.16", label: "开服日期", hint: "玩家自发组织，持续运营" },
  { value: "1.7.2–26.3", label: "Java 版兼容", hint: "离线模式，无需正版账号" },
  { value: "0 元", label: "永久免费", hint: "无付费内容、无广告" },
  { value: "1800+", label: "特色内容", hint: "300+ 新结构 / 1000+ 成就" },
  { value: "96.9%", label: "稳定运行", hint: "硬件与负载全公开" },
  { value: "AGPL-3.0", label: "开源协议", hint: "官网源码完全公开" },
];

const HIGHLIGHTS = [
  {
    icon: Cpu,
    title: "全版本，零门槛",
    body: "Java 1.7.2 到 26.3 都能连；离线模式不用正版账号，下载客户端就能进服。",
    href: "/downloads",
    link: "下载客户端",
  },
  {
    icon: Blocks,
    title: "内容一点点攒出来",
    body: "300+ 新结构、1000+ 成就、500+ 切石机配方；每次更新同步写在 PCL2 首页。",
    href: "/changelog",
    link: "查看更新日志",
  },
  {
    icon: ShieldCheck,
    title: "能公开的都公开",
    body: "Ryzen 9 9950X 硬件、服务器状态、存档备份与官网源码都可以直接查。",
    href: "/status",
    link: "查看服务器状态",
  },
];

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
    links: [],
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

const mapPoint = (lat: number, lon: number) => ({
  x: ((lon + 180) / 360) * 1000,
  y: ((90 - lat) / 180) * 500,
});

/** 世界陆地轮廓：Natural Earth 1:110m land（公有领域），等距圆柱投影，简化后约 10 KB。 */
const WORLD_PATH =
  "M334.5 472.3L332.9 475.0L315.9 472.9ZM374.6 466.8L379.6 472.3L349.5 474.0L364.8 466.8ZM163.3 454.2L170.2 454.1L159.4 454.6ZM151.2 454.1L155.5 455.2L146.4 454.1ZM225.1 449.8L232.8 451.4L215.7 449.7ZM309.9 447.1L302.6 451.4L291.6 449.1L299.8 447.8L304.9 441.3ZM337.2 428.2L327.7 430.0L327.4 433.9L317.6 438.8L328.3 446.4L331.0 454.7L303.9 462.9L285.4 463.1L295.4 466.4L283.3 469.9L338.3 481.2L420.7 473.2L417.5 470.2L401.0 470.7L400.6 467.6L451.3 458.7L457.1 453.2L480.9 447.0L575.3 445.7L594.1 440.3L607.4 443.8L651.5 432.8L670.6 438.8L691.4 438.7L693.5 442.3L688.4 445.3L691.9 446.3L688.7 449.6L694.1 450.7L705.2 444.1L744.4 433.9L766.1 437.2L785.6 432.1L794.9 435.9L815.6 433.0L832.9 436.9L875.2 431.4L881.8 436.0L904.1 435.9L975.6 449.2L954.4 461.8L963.9 468.8L949.4 469.9L943.9 474.8L970.6 482.8L1000.0 485.3L1000.0 500.0L0.0 500.0L2.6 483.7L102.5 486.2L73.4 482.5L75.4 477.9L64.3 475.3L93.3 473.2L68.5 469.6L60.1 463.6L79.6 465.0L94.2 462.4L93.9 459.4L124.4 456.4L183.5 454.8L201.2 458.8L221.9 458.0L212.0 451.7L292.0 455.2L312.9 451.3L309.6 443.7L311.8 437.0L325.0 429.6L341.0 426.5ZM311.8 399.6L319.3 401.9L307.7 404.2L292.6 396.8L302.5 400.2L307.4 395.9ZM337.4 391.9L338.8 394.2L330.0 394.0ZM695.2 388.1L691.0 388.3L691.5 385.1ZM903.9 363.3L911.9 363.5L910.9 370.0L905.7 371.0ZM980.6 363.7L984.0 364.9L980.8 371.8L970.4 379.6L963.0 378.4ZM985.0 350.4L995.9 354.7L986.8 365.8L982.8 359.7L985.3 353.8L979.5 345.9ZM639.0 287.7L630.8 319.3L622.3 319.4L620.2 311.3L623.5 295.0L632.5 290.5L636.7 283.4ZM898.8 288.2L903.8 291.6L906.6 302.7L925.4 322.4L924.7 337.9L916.7 354.0L906.4 358.4L890.7 355.6L883.9 345.5L880.1 347.9L882.8 341.4L877.7 346.9L864.8 337.5L827.8 347.4L819.5 345.0L821.4 337.8L814.8 322.5L817.3 323.1L817.1 310.4L835.7 304.7L849.1 289.5L860.1 291.6L867.7 280.9L879.1 282.9L876.4 291.7L889.5 299.2L895.9 279.6ZM845.7 278.2L842.9 278.4L853.7 273.3ZM827.5 272.5L830.9 274.2L824.3 275.1ZM801.7 268.8L821.4 273.3L792.7 269.0L794.6 266.4ZM922.2 265.2L912.0 266.0L920.9 261.6ZM872.6 253.2L876.3 259.4L884.2 254.7L901.6 260.7L918.6 279.4L902.1 271.2L896.2 275.9L882.3 273.4L885.2 270.3L883.1 265.0L869.4 261.4L866.6 257.8L871.4 256.2L862.6 252.6ZM847.9 246.1L833.8 249.3L835.9 253.9L842.6 251.7L837.5 255.3L842.1 264.8L836.0 257.3L834.5 265.4L831.6 264.9L833.4 248.4ZM857.5 246.9L855.8 252.5L855.4 244.0ZM793.9 266.3L785.0 261.7L764.7 234.8L770.8 235.4L788.4 249.7L794.7 258.5ZM827.4 244.9L830.5 247.5L827.3 247.8L822.6 261.1L806.2 258.2L803.0 251.3L804.6 244.4L813.9 241.4L824.2 230.8L831.1 235.0L825.9 241.0ZM851.0 226.6L848.3 234.5L843.4 228.2L838.7 230.0L848.4 222.9ZM725.6 232.8L721.9 231.2L722.6 222.7L727.2 229.1ZM844.4 221.4L839.9 223.0L844.7 218.8ZM829.2 224.1L825.5 226.8L832.0 218.4ZM838.6 217.0L842.0 217.8L838.9 221.0ZM848.6 216.2L846.7 221.8L845.2 215.1ZM837.6 213.7L836.8 216.1L834.2 212.6ZM837.0 198.6L840.3 202.5L838.1 210.2L844.3 211.7L844.7 215.2L833.5 208.4ZM298.4 194.8L310.2 198.3L293.2 199.0L299.1 198.1ZM806.5 198.1L801.7 196.2L807.7 194.2ZM278.7 186.8L293.9 193.7L284.0 194.8L272.8 187.1L264.0 189.2ZM836.6 186.7L835.4 189.0L833.6 184.6L837.5 179.7ZM543.1 143.8L541.9 148.3L534.5 145.5ZM525.6 135.5L524.5 141.9L522.7 136.2ZM891.6 146.8L889.6 152.4L877.2 157.0L875.2 153.9L863.9 155.9L866.7 157.9L861.7 162.7L859.5 157.5L868.4 151.6L876.9 151.3L892.7 135.1ZM899.8 127.3L904.3 129.8L888.8 134.5L894.4 123.5ZM344.1 109.2L342.2 111.6L351.5 113.2L352.6 120.4L349.3 117.4L335.4 117.8L346.1 106.7ZM899.0 109.0L901.8 114.0L897.7 113.0L898.6 121.8L894.7 122.3L895.0 99.4ZM481.1 104.8L472.3 106.1L473.1 100.3L481.3 96.7L484.3 98.5ZM75.0 91.3L70.4 90.4L77.4 90.0ZM491.7 87.1L488.7 90.1L494.6 89.8L491.3 94.5L504.7 103.5L504.0 107.5L485.4 111.2L490.5 107.1L485.4 105.6L487.3 101.4L491.8 100.0L482.9 92.3L486.1 87.1ZM263.4 67.6L277.5 73.0L257.7 73.5ZM459.7 65.4L462.2 69.1L448.2 73.6L436.8 72.3L439.5 71.1L433.5 69.7L438.3 68.4L432.4 67.7ZM289.3 63.5L285.5 62.3L291.3 61.1ZM13.8 65.0L28.1 66.7L19.6 71.5L3.6 66.4L0.0 69.5L0.0 58.4ZM3.6 53.1L0.0 51.3L6.7 52.0ZM248.5 57.0L257.4 63.3L262.4 55.9L270.5 56.5L274.3 62.2L261.8 65.1L241.2 77.7L237.0 86.3L243.6 91.4L271.5 96.8L278.0 107.8L281.7 104.0L278.3 98.1L287.4 93.0L281.9 86.7L285.2 83.7L283.0 76.9L294.9 76.5L306.7 80.4L307.5 86.2L312.1 88.3L320.6 82.4L328.3 93.5L340.7 98.3L345.3 105.1L333.2 110.4L315.6 110.5L302.5 119.9L319.3 113.2L320.9 121.6L329.1 122.5L331.9 119.4L333.9 122.4L318.4 129.0L316.2 126.5L321.0 124.2L313.5 124.6L303.6 130.5L305.7 134.3L290.2 140.3L289.1 146.6L287.9 141.2L289.6 151.2L274.1 162.7L276.7 180.0L266.4 166.4L239.3 167.5L231.7 171.4L228.1 187.7L232.5 196.3L244.3 198.0L249.2 191.7L258.2 190.2L253.0 205.9L268.3 207.6L267.2 219.2L273.8 225.6L286.6 226.0L300.7 215.5L300.8 224.8L305.7 216.2L310.6 220.7L328.1 220.2L326.7 222.4L341.3 233.4L357.5 238.3L360.0 250.2L375.3 254.3L376.2 257.5L388.9 258.0L401.1 264.3L403.5 270.4L392.6 286.3L386.3 310.9L367.6 319.1L364.2 329.7L350.5 345.5L337.7 344.2L342.3 352.5L335.5 357.6L326.8 357.9L325.7 364.0L319.1 364.1L323.7 368.2L313.1 376.5L316.7 383.7L307.9 390.9L310.7 395.4L302.8 399.5L291.8 395.2L290.0 385.2L294.1 380.4L289.9 379.6L298.0 367.7L293.5 370.1L301.6 340.1L305.1 304.9L301.5 298.2L288.9 290.7L274.3 267.0L278.4 257.4L275.2 252.9L285.8 239.3L282.8 226.9L279.0 225.2L275.3 229.9L262.1 222.4L257.0 213.1L212.5 199.2L207.0 194.6L205.5 186.7L181.2 161.7L196.0 185.6L188.4 181.3L174.2 158.2L164.9 153.9L154.4 138.0L153.6 116.2L159.5 119.2L158.8 113.9L146.0 108.8L127.6 88.5L91.3 80.9L78.6 85.7L81.6 79.8L59.9 94.5L42.3 98.9L63.8 86.3L50.1 87.0L38.6 79.2L53.4 70.0L33.0 67.6L50.9 66.3L36.8 60.1L65.1 51.8L120.8 58.6L144.1 54.2L197.6 62.8L205.1 58.9L218.2 62.1L228.7 59.5L233.0 63.1L238.2 58.1L232.0 55.3L235.5 50.2ZM182.9 46.9L199.5 51.0L198.9 47.0L204.1 47.0L219.2 56.7L185.2 59.6L174.1 55.7L187.7 54.5L168.3 51.2ZM259.5 46.8L271.3 45.1L275.7 49.8L299.3 51.2L314.0 57.8L308.9 59.1L328.2 64.3L322.4 69.4L311.1 65.9L320.4 73.9L308.9 72.9L316.2 78.0L292.1 70.3L284.1 71.6L283.6 68.6L294.6 68.2L297.4 61.9L280.7 55.1L250.3 52.2L251.6 46.9L261.6 45.0ZM221.2 44.9L229.5 45.1L231.3 50.9L215.3 48.6L221.0 48.0L217.9 46.2ZM241.1 47.9L235.0 49.8L233.3 46.0L248.6 44.8ZM165.4 51.7L150.2 50.4L155.7 45.3L153.0 43.6L179.1 45.9ZM226.4 36.9L227.3 41.7L215.3 40.1ZM199.4 38.3L206.4 40.3L188.3 43.3L173.0 41.0L179.4 37.6ZM659.8 53.6L642.9 50.0L654.5 41.4L691.3 37.4L662.4 43.6L653.9 49.0ZM237.0 35.8L278.2 41.9L250.7 43.0L230.2 36.8ZM797.1 36.2L817.0 39.3L803.9 43.9L852.7 45.7L864.7 53.4L867.4 50.5L888.5 51.4L886.5 48.8L890.2 47.6L971.0 59.2L973.5 55.3L988.1 55.9L1000.0 58.4L1000.0 69.5L992.8 70.5L997.9 76.9L973.1 83.7L954.3 83.7L950.0 88.2L953.3 90.0L950.3 97.6L935.5 108.3L933.1 92.3L956.9 76.2L944.8 81.8L942.5 78.4L935.3 79.3L928.4 84.0L930.7 85.7L895.0 86.0L875.4 98.0L888.6 99.5L892.7 104.9L883.9 121.4L854.3 139.6L858.6 152.5L851.3 154.5L852.4 147.5L846.4 144.1L848.1 140.1L836.3 142.0L837.9 136.3L827.9 141.1L830.3 146.0L839.9 146.0L831.0 153.0L838.6 162.0L838.0 171.6L821.9 186.7L806.8 193.5L801.5 189.7L794.1 195.1L803.7 212.7L803.3 217.6L792.1 226.1L778.0 212.8L775.6 224.3L786.0 234.7L789.5 246.4L781.6 242.3L773.2 228.3L769.9 203.0L761.6 205.4L762.0 199.4L753.9 186.8L741.6 190.3L723.1 205.8L721.8 221.2L715.4 227.9L704.3 205.6L701.8 190.7L695.8 192.0L684.4 179.4L659.4 178.5L656.9 174.6L652.0 176.4L643.1 172.6L639.2 166.3L633.3 166.7L643.9 183.3L650.0 183.0L656.6 176.7L657.9 182.7L666.1 188.0L653.5 202.1L620.8 214.9L618.5 203.4L596.2 172.1L597.0 168.1L594.2 173.2L590.1 167.1L604.1 198.3L618.7 217.4L623.9 221.0L642.0 216.6L641.8 220.4L632.6 238.3L608.9 263.0L613.3 290.8L596.6 305.0L598.9 315.9L590.5 321.5L589.5 329.9L571.6 344.3L551.0 344.8L532.8 300.2L538.0 279.8L533.1 264.0L524.4 253.1L526.1 239.6L516.4 238.2L512.0 232.6L475.0 236.6L453.9 216.2L451.0 209.1L455.1 199.7L452.9 189.2L483.5 150.7L494.0 152.3L526.4 146.2L530.8 147.5L528.7 156.2L553.0 165.9L559.8 158.8L593.8 164.0L600.4 148.2L576.8 148.2L572.7 140.4L593.1 133.3L606.5 136.3L615.8 133.4L601.9 124.3L608.7 118.7L597.1 121.5L600.9 124.7L594.1 126.8L590.2 124.1L592.5 122.0L585.4 120.6L576.9 131.7L580.0 136.0L562.9 138.2L566.8 145.4L562.5 148.9L554.3 134.1L536.5 123.0L535.0 127.5L551.3 138.4L546.9 137.7L544.7 144.5L542.8 138.8L524.7 126.8L508.6 130.3L494.0 148.1L475.3 147.6L473.9 130.5L496.2 127.7L496.7 122.2L487.2 114.8L495.5 114.9L494.6 111.7L522.6 101.3L523.7 91.4L529.4 89.6L526.8 95.9L530.4 100.0L554.6 98.8L559.1 96.7L559.9 90.5L567.0 91.6L564.8 85.6L580.9 83.3L559.2 81.3L559.8 74.5L570.6 69.1L561.6 67.4L549.6 75.7L547.6 79.6L552.2 83.1L544.1 94.2L536.0 96.2L528.8 84.8L515.7 87.3L513.9 77.9L541.0 61.6L568.2 52.7L578.2 52.3L614.1 62.6L606.6 66.7L592.2 64.9L602.8 72.6L603.3 69.0L610.0 70.8L616.9 65.3L622.1 66.5L620.7 59.5L628.5 60.4L628.7 64.8L649.2 58.7L666.5 60.3L668.2 56.0L690.3 60.9L685.3 52.7L692.2 47.7L701.6 47.8L699.6 51.6L704.6 60.0L698.0 65.8L701.2 66.2L708.5 61.8L703.1 51.5L707.4 47.7L712.1 52.4L715.5 49.3L726.4 50.7L723.6 45.4L741.2 44.6L738.9 43.2L742.1 41.3L789.9 34.2ZM791.9 32.5L776.2 33.6L783.6 29.6ZM550.7 28.6L559.8 30.7L544.2 36.7L529.0 28.7ZM570.7 26.6L576.1 27.6L548.2 26.9ZM777.6 30.9L753.3 26.8L766.5 24.3ZM258.3 28.7L261.6 29.6L247.8 32.7L231.4 27.3L243.3 24.3ZM309.7 19.1L328.2 20.5L286.4 29.7L290.6 31.9L276.2 38.4L251.4 37.6L254.8 33.6L264.0 34.6L255.7 32.3L263.6 29.6L258.5 27.1L272.6 26.5L245.6 22.5ZM424.7 18.0L442.1 20.2L411.4 21.7L466.1 24.2L444.3 27.3L450.7 27.4L445.3 31.2L448.7 36.2L439.8 37.1L444.9 38.6L442.6 41.2L446.2 43.6L434.5 46.4L438.1 49.5L431.1 49.1L439.6 53.7L429.0 51.6L426.8 54.9L437.9 55.2L389.4 68.2L381.1 75.9L379.5 83.1L365.9 80.9L356.6 73.3L350.1 63.4L358.7 55.8L348.1 56.6L349.0 53.3L357.2 54.0L344.9 51.0L348.0 48.4L337.3 40.2L309.7 38.7L301.7 36.1L314.5 35.1L296.4 33.2L317.5 29.5L311.0 27.5L326.0 22.9L376.3 23.2L370.1 20.5Z";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="py-12 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* -------------- 定位与封面 -------------- */}
          <section>
            <div className="text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-secondary/80 px-4 py-2 text-sm font-medium text-foreground/70">
                <span className="h-2 w-2 rounded-full bg-primary" />
                Est. 2024.09.16 · 免费 Minecraft Java 社区
              </div>
              <h1 className="mt-0 text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
                {BRAND_NAME} <span className="text-primary">|</span> 关于我们
              </h1>
              <p className="mx-auto mt-5 max-w-3xl text-lg font-light text-muted-foreground sm:text-xl">
                一个玩家自发组织的 Minecraft 社区服务器。
                <span className="font-semibold text-foreground">不用正版、不收费、无广告</span>
                ，1.7.2–26.3 随时上线就能玩。
              </p>
              <div className="mt-8">
                <ServerIpBox />
              </div>
              <div className="mx-auto mt-8 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg" className="h-11 rounded-xl px-5">
                  <a href={QQ_GROUP_URL} target="_blank" rel="noopener noreferrer">
                    加入 QQ 群 <ArrowUpRight />
                  </a>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-11 rounded-xl px-5">
                  <Link href="/status">
                    <Server /> 服务器状态
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-11 rounded-xl px-5">
                  <Link href="/gallery">
                    <Camera /> 玩家截图册
                  </Link>
                </Button>
              </div>
            </div>

            <div className="relative mt-12 overflow-hidden rounded-3xl border border-foreground/10 bg-black shadow-sm">
              <div className="relative aspect-[16/9] max-h-[460px] w-full">
                <Image
                  src={COVER_URL}
                  alt="Minecraft 15 周年官方角色群像"
                  fill
                  priority
                  unoptimized
                  sizes="(max-width: 1280px) 100vw, 1280px"
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-5 text-white sm:p-7">
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.2em] text-white/70 uppercase">
                      Minecraft 15th Anniversary
                    </p>
                    <p className="mt-1 text-base font-medium">
                      官方 15 周年群像 · 致所有还在方块世界里的人
                    </p>
                  </div>
                  <span className="rounded-full border border-white/25 bg-black/30 px-3 py-1 text-xs backdrop-blur-sm">
                    Est. 2024.09.16
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* -------------- 01 这是一个什么服 -------------- */}
          <section className="mt-16 md:mt-24" aria-label="这是一个什么服">
            <div className="mb-8">
              <p className={SECTION_LABEL}>01 / What it is</p>
              <h2 className={SECTION_TITLE}>这是一个什么服</h2>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-foreground/10 py-5 text-sm">
              {AT_A_GLANCE.map((item, index) => (
                <div key={item.label} className="flex items-baseline gap-2">
                  {index > 0 && (
                    <span className="mr-3 text-foreground/20" aria-hidden="true">
                      /
                    </span>
                  )}
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {item.value}
                  </span>
                  <span className="text-xs text-muted-foreground">{item.label}</span>
                </div>
              ))}
            </div>

            <ol className="divide-y divide-foreground/10">
              {HIGHLIGHTS.map((item, index) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.title}
                    className="grid gap-3 py-6 sm:grid-cols-[2.5rem_2.5rem_1fr_auto] sm:items-center sm:gap-5"
                  >
                    <span className="font-mono text-xs text-primary">0{index + 1}</span>
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-secondary">
                      <Icon className="h-5 w-5 text-foreground/75" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {item.body}
                      </p>
                    </div>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 text-sm font-medium text-foreground/80 hover:text-foreground"
                    >
                      {item.link} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* -------------- 02 服务与运行状态 -------------- */}
          <section className="mt-16 md:mt-20">
            <div className="mb-8">
              <p className={SECTION_LABEL}>02 / Where it runs</p>
              <h2 className={SECTION_TITLE}>服务与运行状态</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                主服状态实时读取，其余节点只列必要信息；技术细节可按需展开。
              </p>
            </div>
            <div className="grid gap-4 lg:grid-cols-12">
              {/* 主服：唯一需要玩家主动连接的服务，单独突出 */}
              <div className="rounded-3xl border border-primary/25 bg-card p-6 shadow-sm lg:col-span-7">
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
                    查看技术信息（ASN / IP / 坐标）
                  </summary>
                  <div className="mt-2.5 font-mono text-[11px] leading-relaxed text-muted-foreground/80">
                    {SERVICE_NODES[0].network}（{SERVICE_NODES[0].ip}） · {SERVICE_NODES[0].coords}
                  </div>
                </details>
              </div>

              {/* 迷你地图：只做方位示意，桌面端展示，移动端隐藏 */}
              <div className="hidden rounded-3xl border border-foreground/10 bg-card p-4 shadow-sm md:block lg:col-span-5">
                <svg
                  viewBox="0 0 1000 500"
                  role="img"
                  aria-label="服务节点位置示意图"
                  className="h-auto w-full rounded-2xl bg-secondary/50"
                >
                  <defs>
                    <pattern
                      id="about-map-grid"
                      width="50"
                      height="50"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M 50 0 L 0 0 0 50"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="0.6"
                        className="text-foreground/8"
                      />
                    </pattern>
                  </defs>
                  <rect width="1000" height="500" fill="url(#about-map-grid)" />
                  <path d={WORLD_PATH} className="fill-foreground/12" />
                  {SERVICE_NODES.map((node) => {
                    const { x, y } = mapPoint(node.lat, node.lon);
                    const [dx, dy] = node.labelOffset;
                    return (
                      <g key={node.id} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                        <title>{`${node.name} · ${node.location}`}</title>
                        <circle r="11" className="fill-primary/18" />
                        <circle r="3.5" className="fill-primary" />
                        <line
                          x1="0"
                          y1="0"
                          x2={dx}
                          y2={dy}
                          className="stroke-primary/60"
                          strokeWidth="1.2"
                        />
                        <circle cx={dx} cy={dy} r="8" className="fill-primary" />
                        <text
                          x={dx}
                          y={dy + 3}
                          textAnchor="middle"
                          className="fill-primary-foreground text-[10px] font-bold"
                        >
                          {node.id}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  编号与下方节点对应 · Natural Earth 公有领域数据
                </p>
              </div>
            </div>

            {/* 其余节点：弱化、等宽紧凑，技术细节默认收起 */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SERVICE_NODES.slice(1).map((node) => (
                <div
                  key={node.id}
                  className="rounded-2xl border border-foreground/10 bg-card p-4 shadow-sm"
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
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">为我们提供服务的服务商</h3>
                <p className="text-xs text-muted-foreground">网站、资源分发与域名支持</p>
              </div>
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

          {/* -------------- 03 团队与联系 -------------- */}
          <section id="team" className="mt-16 scroll-mt-24 md:mt-24">
            <div className="mb-8">
              <p className={SECTION_LABEL}>03 / People &amp; contact</p>
              <h2 className={SECTION_TITLE}>谁在做，怎么找到我们</h2>
            </div>

            <div className="grid gap-10 lg:grid-cols-12">
              {/* 左：团队名录 */}
              <div className="lg:col-span-7">
                <h3 className="text-sm font-semibold text-foreground">核心团队</h3>
                <ul className="mt-4 divide-y divide-foreground/10 border-y border-foreground/10">
                  {TEAM.map((member) => (
                    <li key={member.name} className="flex items-center gap-4 py-4">
                      <Image
                        src={member.avatar}
                        alt={`${member.name} 的 QQ 头像`}
                        width={48}
                        height={48}
                        unoptimized
                        className="h-12 w-12 shrink-0 rounded-xl border border-foreground/10 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-semibold text-foreground">{member.name}</h4>
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
                            {member.role}
                          </span>
                        </div>
                        {member.duty && (
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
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
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>头像取自 Wiki 团队页公示的 QQ 头像。</span>
                  <Link
                    href="/join"
                    className="inline-flex items-center gap-1 text-foreground/80 hover:text-foreground"
                  >
                    查看招募岗位 <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* 右：联系方式、支持时间与公开依据 */}
              <div className="space-y-6 lg:col-span-5">
                <div>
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
                            <div className="text-xs font-semibold text-foreground">
                              {method.name}
                            </div>
                            <div className="truncate font-mono text-[11px] text-muted-foreground">
                              {method.value}
                            </div>
                          </div>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" />
                        </a>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-foreground/10 pt-5">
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

                <div className="border-t border-foreground/10 pt-5">
                  <h3 className="text-sm font-semibold text-foreground">公开可查的依据</h3>
                  <ul className="mt-3 space-y-2.5">
                    {TRUST.map((item) => {
                      const Icon = item.icon;
                      const cls =
                        "group flex items-center gap-3 text-xs transition-colors hover:text-foreground";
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
            </div>
          </section>

          {/* -------------- 最终 CTA -------------- */}
          <section className="mt-16 md:mt-20">
            <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-accent/20 p-8 shadow-sm md:p-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-32 -right-16 h-80 w-80 rounded-full bg-primary/12 blur-[90px]"
              />
              <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className={SECTION_LABEL}>Join the world</p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                    想来玩，现在就能进<span className="text-primary">.</span>
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
                    把{" "}
                    <code className="rounded bg-card/80 px-1.5 py-0.5 font-mono text-foreground">
                      mc.endlesspixel.cn
                    </code>{" "}
                    填进 Minecraft「添加服务器」，或者加群找人一起开荒。
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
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
