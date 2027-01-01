import type { Metadata } from "next";
import { Suspense } from "react";
import LoginContent from "./LoginContent";
import { LoginSkeleton } from "@/components/ui/skeleton-templates";

export const metadata: Metadata = {
  title: "登录",
  description: "登录 EndlessPixel 账号，查看个人游戏数据、参与社区功能并使用 EPBot。",
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginContent />
    </Suspense>
  );
}
