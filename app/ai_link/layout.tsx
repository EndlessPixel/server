import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "外部链接跳转",
  description: "EndlessPixel 外部链接安全提示页。",
  robots: { index: false, follow: true },
};

export default function AiLinkLayout({ children }: { children: React.ReactNode }) {
  return children;
}
