import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "个人主页",
  description: "查看你的账号信息、游戏资料与成就进度。",
  robots: { index: false, follow: true },
};

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
