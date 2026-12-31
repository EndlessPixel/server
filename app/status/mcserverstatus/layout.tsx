import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "MC 服务器实时状态",
  description:
    "实时查看 EndlessPixel Minecraft 服务器的在线人数、TPS、延迟、版本与 MOTD 等运行状态信息。",
  alternates: { canonical: "https://www.endlesspixel.cn/status/mcserverstatus" },
  openGraph: {
    title: "MC 服务器实时状态 | EndlessPixel Minecraft 服务器",
    description: "实时查看 EndlessPixel Minecraft 服务器的在线人数、TPS、延迟与运行状态。",
    url: "https://www.endlesspixel.cn/status/mcserverstatus",
    type: "website",
    images: [{ url: "/banner.jpg", width: 1200, height: 630, alt: "EndlessPixel 服务器实时状态" }],
  },
};

export default function McServerStatusLayout({ children }: { children: React.ReactNode }) {
  return children;
}
