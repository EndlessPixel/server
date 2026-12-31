import type { Metadata } from "next";
import { Suspense } from "react";
import LoginContent from "./LoginContent";

export const metadata: Metadata = {
  title: "登录",
  description: "登录 EndlessPixel 账号，查看个人游戏数据、参与社区功能并使用 EPBot。",
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={<div className="flex min-h-screen items-center justify-center">加载中...</div>}
    >
      <LoginContent />
    </Suspense>
  );
}
